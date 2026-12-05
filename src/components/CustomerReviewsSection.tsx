import React, { useState } from 'react';
import {
  Star,
  CheckCircle,
  Edit3,
  Trash2,
  LogOut,
  Loader2,
  MessageSquarePlus,
  ShieldCheck,
} from 'lucide-react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';

export interface LiveReview {
  id: string;
  authorUid: string;
  authorName: string;
  roleOrLocation: string;
  rating: number;
  comment: string;
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

const FEATURED_STORIES = [
  {
    id: 'featured-1',
    quote:
      'Amata Floral Muse styled our wedding in Nakuru, and the arrangements were breathtakingly luxurious. The decade of experience truly shows in every single detail.',
    name: 'Amina & David',
    role: 'Wedding Clients · Nakuru',
    rating: 5,
  },
  {
    id: 'featured-2',
    quote:
      'As an international floral wholesaler, finding reliable export-grade roses from Kenya is crucial. Amata Floral Muse delivers exceptional stem quality and cold-chain reliability.',
    name: 'Marcus Vance',
    role: 'Floral Importer · UK',
    rating: 5,
  },
  {
    id: 'featured-3',
    quote:
      'Their event styling transformed our corporate gala into an unforgettable botanical dream. Exceptional professionalism and creativity.',
    name: 'Grace Nakato',
    role: 'Corporate Event Planner · Nairobi',
    rating: 5,
  },
];

interface CustomerReviewsSectionProps {
  user: User | null;
  isAdmin: boolean;
  reviews: LiveReview[];
  quotaLimited?: boolean;
}

export function CustomerReviewsSection({
  user,
  isAdmin,
  reviews,
  quotaLimited = false,
}: CustomerReviewsSectionProps) {
  const [authorName, setAuthorName] = useState('');
  const [roleOrLocation, setRoleOrLocation] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Pre-fill display name once user signs in if field is empty
  React.useEffect(() => {
    if (user?.displayName && !authorName && !editingReviewId) {
      setAuthorName(user.displayName.slice(0, 80));
    }
  }, [user, authorName, editingReviewId]);

  const handleSignIn = async () => {
    setErrorMsg('');
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete Google Sign-In.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setEditingReviewId(null);
    await signOut(auth);
  };

  const startEdit = (review: LiveReview) => {
    setErrorMsg('');
    setSuccessMsg('');
    setEditingReviewId(review.id);
    setAuthorName(review.authorName);
    setRoleOrLocation(review.roleOrLocation);
    setRating(review.rating);
    setComment(review.comment);
  };

  const cancelEdit = () => {
    setEditingReviewId(null);
    setAuthorName(user?.displayName?.slice(0, 80) || '');
    setRoleOrLocation('');
    setRating(5);
    setComment('');
    setErrorMsg('');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!user) {
      setErrorMsg('Please sign in with Google to leave a verified review.');
      return;
    }

    const cleanName = authorName.trim();
    const cleanRole = roleOrLocation.trim();
    const cleanComment = comment.trim();
    const safeRating = Math.min(5, Math.max(1, Math.round(Number(rating))));

    if (cleanName.length < 2 || cleanName.length > 80) {
      setErrorMsg('Your name must be between 2 and 80 characters.');
      return;
    }
    if (cleanRole.length < 2 || cleanRole.length > 80) {
      setErrorMsg('Occasion or city must be between 2 and 80 characters.');
      return;
    }
    if (cleanComment.length < 5 || cleanComment.length > 600) {
      setErrorMsg('Your review must be between 5 and 600 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingReviewId) {
        await updateDoc(doc(db, 'reviews', editingReviewId), {
          authorName: cleanName,
          roleOrLocation: cleanRole,
          rating: safeRating,
          comment: cleanComment,
        });
        setEditingReviewId(null);
        setSuccessMsg('Your review has been updated.');
      } else {
        await addDoc(collection(db, 'reviews'), {
          authorUid: user.uid,
          authorName: cleanName,
          roleOrLocation: cleanRole,
          rating: safeRating,
          comment: cleanComment,
          createdAt: serverTimestamp(),
        });
        setSuccessMsg('Thank you! Your verified review is now live.');
      }
      setRoleOrLocation('');
      setRating(5);
      setComment('');
    } catch (err) {
      if (err instanceof Error && /quota|resource-exhausted/i.test(err.message)) {
        setErrorMsg('Daily database quota was reached. Live submissions will resume tomorrow.');
      } else {
        handleFirestoreError(
          err,
          editingReviewId ? OperationType.UPDATE : OperationType.CREATE,
          editingReviewId ? `reviews/${editingReviewId}` : 'reviews'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    setErrorMsg('');
    setSuccessMsg('');
    setDeletingId(reviewId);
    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
      if (editingReviewId === reviewId) {
        cancelEdit();
      }
      setSuccessMsg('Review deleted.');
    } catch (err) {
      if (err instanceof Error && /quota|resource-exhausted/i.test(err.message)) {
        setErrorMsg('Daily database quota was reached. Please try again tomorrow.');
      } else {
        handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const totalCount = reviews.length + FEATURED_STORIES.length;
  const averageRating = (
    (reviews.reduce((sum, r) => sum + r.rating, 0) +
      FEATURED_STORIES.reduce((sum, r) => sum + r.rating, 0)) /
    totalCount
  ).toFixed(1);

  return (
    <section id="reviews" className="py-24 px-6 lg:px-12 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs uppercase tracking-widest text-[#831843] font-semibold">
            Client Stories &amp; Live Reviews
          </p>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#1c1917]">
            Words from Our Cherished Clients
          </h2>
          <p className="text-sm text-[#57534e]">
            Read verified feedback from couples, corporate hosts, and floral buyers—or share your own experience with Amata Floral Muse.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-[#f5f5f4] px-5 py-3 rounded-2xl border border-[#e7e5e4] shrink-0">
          <div className="flex text-amber-500 gap-0.5">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-current" />
            ))}
          </div>
          <div className="text-xs">
            <span className="font-bold text-[#1c1917] text-sm tabular-nums">
              {averageRating}
            </span>
            <span className="text-[#78716c] ml-1.5">
              ({totalCount} {totalCount === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Reviews List */}
        <div className="lg:col-span-7 space-y-5">
          {reviews.map((rev) => {
            const canModify = Boolean(
              user && (user.uid === rev.authorUid || isAdmin)
            );
            return (
              <div
                key={rev.id}
                className="bg-white p-6 sm:p-7 rounded-2xl border border-[#e7e5e4] shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className="flex text-amber-500 gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < rev.rating
                              ? 'fill-current'
                              : 'text-stone-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Verified Client
                    </span>
                  </div>

                  {canModify && (
                    <div className="flex items-center gap-1">
                      {user?.uid === rev.authorUid && (
                        <button
                          type="button"
                          onClick={() => startEdit(rev)}
                          aria-label="Edit review"
                          className="p-1.5 rounded-lg text-stone-500 hover:text-[#831843] hover:bg-stone-100 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={deletingId === rev.id}
                        onClick={() => handleDeleteReview(rev.id)}
                        aria-label="Delete review"
                        className="p-1.5 rounded-lg text-stone-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {deletingId === rev.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-[#44403c] text-sm leading-relaxed italic">
                  &ldquo;{rev.comment}&rdquo;
                </p>

                <div className="pt-3 border-t border-[#f5f5f4]">
                  <p className="font-serif font-bold text-[#1c1917] text-sm">
                    {rev.authorName}
                  </p>
                  <p className="text-xs text-[#78716c]">{rev.roleOrLocation}</p>
                </div>
              </div>
            );
          })}

          {/* Featured Client Stories */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
            {FEATURED_STORIES.map((item) => (
              <div
                key={item.id}
                className="bg-white p-6 sm:p-7 rounded-2xl border border-[#e7e5e4] shadow-sm flex flex-col justify-between space-y-4"
              >
                <div className="flex text-amber-500 gap-1">
                  {[...Array(item.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-[#44403c] text-sm leading-relaxed italic">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <div className="pt-3 border-t border-[#f5f5f4]">
                  <p className="font-serif font-bold text-[#1c1917] text-sm">
                    {item.name}
                  </p>
                  <p className="text-xs text-[#78716c]">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Leave a Review Form */}
        <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-3xl border border-[#e7e5e4] shadow-xl lg:sticky lg:top-24 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#831843]/10 text-[#831843] flex items-center justify-center shrink-0">
              <MessageSquarePlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-serif font-bold text-[#1c1917]">
                {editingReviewId ? 'Edit Your Review' : 'Leave a Verified Review'}
              </h3>
              <p className="text-xs text-[#78716c]">
                Real client feedback helps others celebrate with confidence.
              </p>
            </div>
          </div>

          {quotaLimited && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
              Live database reads have reached today&apos;s free-tier limit and will reset automatically tomorrow. Featured client stories remain visible below.
            </div>
          )}

          {errorMsg && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {!user ? (
            <div className="bg-[#fafaf9] rounded-2xl border border-[#e7e5e4] p-6 text-center space-y-4">
              <p className="text-xs text-[#57534e] leading-relaxed">
                To keep our reviews genuine and spam-free, please sign in quickly with Google to publish your rating and story.
              </p>
              <button
                type="button"
                disabled={authLoading}
                onClick={handleSignIn}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#831843] hover:bg-[#581c87] text-white text-xs font-semibold rounded-xl transition-colors shadow-sm cursor-pointer disabled:opacity-60"
              >
                {authLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>Sign in with Google to Review</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div className="flex items-center justify-between gap-2 bg-[#fafaf9] px-3.5 py-2.5 rounded-xl border border-[#e7e5e4] text-xs">
                <span className="text-[#44403c] truncate">
                  Signed in as{' '}
                  <span className="font-semibold text-[#1c1917]">
                    {user.displayName || user.email}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 text-[#78716c] hover:text-[#831843] shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44403c] mb-1">
                  Your Name *
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g., Faith Wanjiru"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#fafaf9] border border-[#e7e5e4] text-[#1c1917] text-sm focus:outline-none focus:border-[#831843]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44403c] mb-1">
                  Occasion or City *
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={roleOrLocation}
                  onChange={(e) => setRoleOrLocation(e.target.value)}
                  placeholder="e.g., Wedding Client · Nakuru"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#fafaf9] border border-[#e7e5e4] text-[#1c1917] text-sm focus:outline-none focus:border-[#831843]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44403c] mb-1.5">
                  Your Rating *
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="p-1.5 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating
                            ? 'text-amber-500 fill-current'
                            : 'text-stone-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs text-[#78716c] ml-2">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#44403c]">
                    Your Review *
                  </label>
                  <span className="text-[11px] text-[#78716c] tabular-nums">
                    {comment.length}/600
                  </span>
                </div>
                <textarea
                  required
                  rows={4}
                  minLength={5}
                  maxLength={600}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how our bouquets, event styling, or export flowers made your occasion special..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#fafaf9] border border-[#e7e5e4] text-[#1c1917] text-sm focus:outline-none focus:border-[#831843] resize-none"
                />
              </div>

              <div className="flex gap-2.5">
                {editingReviewId && (
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="px-4 py-3 bg-stone-200 hover:bg-stone-300 text-[#1c1917] text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 bg-[#831843] hover:bg-[#581c87] text-white text-xs font-semibold rounded-xl transition-colors shadow-md cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {editingReviewId ? 'Save Changes' : 'Publish Verified Review'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
