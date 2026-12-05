import React, { useState } from 'react';
import {
  X,
  Upload,
  Link2,
  Trash2,
  LogOut,
  CheckCircle,
  Lock,
  ImagePlus,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';

export const GALLERY_CATEGORIES = [
  'Weddings & Events',
  'Luxury Bouquets',
  'Export Blooms',
  'Behind the Scenes',
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export interface LiveGalleryPost {
  id: string;
  title: string;
  category: GalleryCategory;
  imageUrl: string;
  caption: string;
  authorUid: string;
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

interface OwnerStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isAdmin: boolean;
  livePosts: LiveGalleryPost[];
  quotaLimited?: boolean;
}

const MAX_IMAGE_CHARS = 340000;

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const tryEncode = (maxDim: number, quality: number): string => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas compression is unavailable in this browser.');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          return canvas.toDataURL('image/jpeg', quality);
        };

        const attempts: [number, number][] = [
          [1024, 0.82],
          [900, 0.72],
          [800, 0.6],
          [680, 0.5],
          [560, 0.42],
        ];

        for (const [dim, q] of attempts) {
          const result = tryEncode(dim, q);
          if (result.length <= MAX_IMAGE_CHARS) {
            resolve(result);
            return;
          }
        }
        reject(
          new Error(
            'This image is still too large after compression. Please pick a smaller photo or paste an HTTPS image link.'
          )
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function OwnerStudioModal({
  isOpen,
  onClose,
  user,
  isAdmin,
  livePosts,
  quotaLimited = false,
}: OwnerStudioModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GalleryCategory>('Weddings & Events');
  const [caption, setCaption] = useState('');
  const [imageMode, setImageMode] = useState<'upload' | 'url'>('upload');
  const [imageUrl, setImageUrl] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google Sign-In could not be completed.';
      setErrorMsg(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    await signOut(auth);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setSuccessMsg('');
    setCompressing(true);
    try {
      const dataUri = await compressImageToDataUrl(file);
      setImageUrl(dataUri);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setCompressing(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!user || !isAdmin) {
      setErrorMsg('Please sign in with an authorized Amata Floral Muse owner account.');
      return;
    }

    const cleanTitle = title.trim();
    const cleanCaption = caption.trim();
    const cleanImage = imageUrl.trim();

    if (cleanTitle.length < 2 || cleanTitle.length > 100) {
      setErrorMsg('Title must be between 2 and 100 characters.');
      return;
    }
    if (cleanCaption.length > 300) {
      setErrorMsg('Caption must be 300 characters or less.');
      return;
    }
    if (
      cleanImage.length < 10 ||
      cleanImage.length > 350000 ||
      !/^(https:\/\/|data:image\/(jpeg|png|webp);base64,).*$/.test(cleanImage)
    ) {
      setErrorMsg(
        'Please upload an image from your device or paste a valid https:// image URL.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'galleryPosts'), {
        title: cleanTitle,
        category,
        imageUrl: cleanImage,
        caption: cleanCaption,
        authorUid: user.uid,
        createdAt: serverTimestamp(),
      });
      setTitle('');
      setCaption('');
      setImageUrl('');
      setSuccessMsg('Live photo published! It is now visible at the top of the Portfolio Showcase.');
    } catch (err) {
      if (err instanceof Error && /quota|resource-exhausted/i.test(err.message)) {
        setErrorMsg('Daily database quota was reached. Please try again tomorrow or upgrade the Firebase plan.');
      } else {
        handleFirestoreError(err, OperationType.CREATE, 'galleryPosts');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    setErrorMsg('');
    setSuccessMsg('');
    setDeletingId(postId);
    try {
      await deleteDoc(doc(db, 'galleryPosts', postId));
      setSuccessMsg('Photo removed from the live portfolio.');
    } catch (err) {
      if (err instanceof Error && /quota|resource-exhausted/i.test(err.message)) {
        setErrorMsg('Daily database quota was reached. Please try again tomorrow.');
      } else {
        handleFirestoreError(err, OperationType.DELETE, `galleryPosts/${postId}`);
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Amata Floral Muse Owner Studio"
    >
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-[#e7e5e4]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#e7e5e4] flex items-center justify-between gap-4 bg-[#fafaf9]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#831843]/10 text-[#831843] flex items-center justify-center shrink-0">
              <ImagePlus className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-[#831843] font-semibold">
                Owner Photo Studio
              </p>
              <h3 className="text-xl font-serif font-bold text-[#1c1917]">
                Publish Live Event &amp; Floral Photos
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Owner Studio"
            className="p-2 rounded-full hover:bg-stone-200/70 text-stone-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          {!user ? (
            <div className="bg-[#fafaf9] border border-[#e7e5e4] rounded-2xl p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#831843]/10 text-[#831843] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h4 className="font-serif font-bold text-lg text-[#1c1917]">
                  Owner Sign-In Required
                </h4>
                <p className="text-xs text-[#57534e] leading-relaxed">
                  Sign in with your authorized Amata Floral Muse Google account (such as{' '}
                  <span className="font-semibold">amatafloralmuse@gmail.com</span>) to upload fresh event, wedding, or bouquet photos directly from your phone or computer.
                </p>
              </div>
              {errorMsg && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                  {errorMsg}
                </p>
              )}
              <button
                type="button"
                disabled={authLoading}
                onClick={handleGoogleSignIn}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#831843] hover:bg-[#581c87] text-white text-xs font-semibold rounded-xl transition-colors shadow-sm cursor-pointer disabled:opacity-60"
              >
                {authLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>Sign in with Google</span>
              </button>
            </div>
          ) : !isAdmin ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-4">
              <p className="text-sm font-medium text-[#1c1917]">
                Signed in as <span className="font-bold">{user.email}</span>
              </p>
              <p className="text-xs text-[#57534e] max-w-md mx-auto leading-relaxed">
                This Google account is not registered as an Owner Studio administrator. You can still post verified customer reviews, or switch to the studio owner Google account to publish portfolio photos.
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1c1917] text-white text-xs font-medium rounded-xl hover:bg-[#831843] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out &amp; Switch Account</span>
              </button>
            </div>
          ) : (
            <>
              {/* Admin Status Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-emerald-900">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Signed in as Owner: <span className="font-semibold">{user.email}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-900 hover:text-[#831843] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              {quotaLimited && (
                <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                  This Firebase project has reached its daily free-tier read limit and will reset tomorrow (or immediately if moved to a standalone project / upgraded plan).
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

              {/* Upload Form */}
              <form onSubmit={handlePublish} className="space-y-4 bg-[#fafaf9] p-5 rounded-2xl border border-[#e7e5e4]">
                <h4 className="font-serif font-bold text-base text-[#1c1917]">
                  Add a New Live Photo
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#44403c] mb-1">
                      Event / Arrangement Title *
                    </label>
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Lake Nakuru Garden Wedding Arch"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#e7e5e4] text-sm text-[#1c1917] focus:outline-none focus:border-[#831843]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#44403c] mb-1">
                      Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as GalleryCategory)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#e7e5e4] text-sm text-[#1c1917] focus:outline-none focus:border-[#831843]"
                    >
                      {GALLERY_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Short Caption / Venue Note (optional)
                  </label>
                  <input
                    maxLength={300}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="e.g., White roses & gold drapery styled in Milimani, Nakuru"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#e7e5e4] text-sm text-[#1c1917] focus:outline-none focus:border-[#831843]"
                  />
                </div>

                {/* Image Source Switcher */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setImageMode('upload')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        imageMode === 'upload'
                          ? 'bg-[#1c1917] text-white'
                          : 'bg-white border border-[#e7e5e4] text-[#44403c]'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload from Phone / PC</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageMode('url')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        imageMode === 'url'
                          ? 'bg-[#1c1917] text-white'
                          : 'bg-white border border-[#e7e5e4] text-[#44403c]'
                      }`}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Paste HTTPS Link</span>
                    </button>
                  </div>

                  {imageMode === 'upload' ? (
                    <label className="block border-2 border-dashed border-[#d6d3d1] hover:border-[#831843] rounded-2xl p-5 text-center bg-white cursor-pointer transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                      <div className="flex flex-col items-center gap-1.5">
                        {compressing ? (
                          <Loader2 className="w-6 h-6 text-[#831843] animate-spin" />
                        ) : (
                          <Upload className="w-6 h-6 text-[#831843]" />
                        )}
                        <span className="text-xs font-semibold text-[#1c1917]">
                          {compressing
                            ? 'Optimizing photo for web...'
                            : 'Tap to choose a photo from camera roll or computer'}
                        </span>
                        <span className="text-[11px] text-[#78716c]">
                          Automatically resized and compressed for fast mobile loading
                        </span>
                      </div>
                    </label>
                  ) : (
                    <input
                      type="url"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://example.com/your-floral-photo.jpg"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#e7e5e4] text-sm text-[#1c1917] focus:outline-none focus:border-[#831843]"
                    />
                  )}

                  {imageUrl && (
                    <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-[#e7e5e4]">
                      <img
                        src={imageUrl}
                        alt="Preview"
                        className="w-20 h-16 rounded-lg object-cover bg-stone-100 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#1c1917]">Photo Ready</p>
                        <p className="text-[11px] text-[#78716c] truncate">
                          {imageUrl.startsWith('data:')
                            ? `Optimized upload (${Math.round(imageUrl.length / 1024)} KB)`
                            : imageUrl}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="text-xs text-[#78716c] hover:text-red-600 cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting || compressing}
                  className="w-full py-3 bg-[#831843] hover:bg-[#581c87] text-white text-xs font-semibold rounded-xl transition-colors shadow-sm cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Publish to Live Portfolio</span>
                </button>
              </form>

              {/* Existing Live Posts */}
              <div className="space-y-3">
                <h4 className="font-serif font-bold text-base text-[#1c1917]">
                  Published Live Photos ({livePosts.length})
                </h4>
                {livePosts.length === 0 ? (
                  <p className="text-xs text-[#78716c] bg-[#fafaf9] rounded-xl p-4 border border-[#e7e5e4]">
                    No live photos added yet. Publish your first photo above and it will appear immediately in the Portfolio Showcase!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {livePosts.map((post) => (
                      <div
                        key={post.id}
                        className="flex items-center gap-3 p-3 rounded-2xl border border-[#e7e5e4] bg-white"
                      >
                        <img
                          src={post.imageUrl}
                          alt={post.title}
                          className="w-16 h-14 rounded-xl object-cover shrink-0 bg-stone-100"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] uppercase tracking-wider text-[#831843] font-semibold block">
                            {post.category}
                          </span>
                          <p className="text-xs font-serif font-bold text-[#1c1917] truncate">
                            {post.title}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={deletingId === post.id}
                          onClick={() => handleDeletePost(post.id)}
                          aria-label={`Delete ${post.title}`}
                          className="p-2 rounded-xl text-stone-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {deletingId === post.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
