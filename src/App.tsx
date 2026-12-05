/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  ShoppingBag, 
  Phone, 
  Mail, 
  MapPin, 
  CheckCircle, 
  Menu, 
  X, 
  Globe, 
  Flower2, 
  MessageCircle,
  Camera,
  Play,
  ImagePlus,
  Share2,
  Check
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  ADMIN_EMAILS,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { LegalModal, LegalTab } from './components/LegalModal';
import { LiveGalleryPost, OwnerStudioModal } from './components/OwnerStudioModal';
import { CustomerReviewsSection, LiveReview } from './components/CustomerReviewsSection';

function openWhatsAppExternal(url: string) {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

const WhatsAppIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125 0-1.484.781-2.219 1.063-2.516.281-.297.609-.375.813-.375.203 0 .406.016.578.016.188 0 .438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.156.328-.313.5-.156.172-.328.391-.469.531-.156.156-.328.328-.141.641.188.313.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.609 1.609.313.156.5.125.688-.078.188-.203.797-.938 1.016-1.25.219-.313.422-.266.719-.156.297.109 1.875.891 2.203 1.047.328.156.547.234.625.375.078.141.078.813-.172 1.516z" />
  </svg>
);

interface Product {
  id: string;
  name: string;
  category: 'bouquets' | 'weddings' | 'export';
  price: number; // in KES
  priceUSD: number;
  image: string;
  isVideo?: boolean;
  description: string;
  details: string[];
}

const PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'Luxury Red Rose Hand Bouquet',
    category: 'bouquets',
    price: 8500,
    priceUSD: 65,
    image: '/assets/aistudio/WhatsApp_Video_2026-12-04_at_12.22.56_PM_8053227f.mp4',
    isVideo: true,
    description: 'A magnificent signature hand bouquet featuring dozens of premium long-stemmed red roses framed with baby’s breath in striking black luxury wrapping.',
    details: ['Hand-crafted daily in Nakuru', 'Includes flower food & water pack', 'Complimentary handwritten gift card', 'Stunning black & white artisan wrapping']
  },
  {
    id: '2',
    name: 'Money & Chocolate Gift Basket',
    category: 'bouquets',
    price: 12500,
    priceUSD: 95,
    image: '/assets/aistudio/WhatsApp_Video_2026-12-04_at_12.22.55_PM_0a65e32e.mp4',
    isVideo: true,
    description: 'An unforgettable gift arrangement combining fresh chrysanthemums, gourmet chocolates, and neatly styled monetary notes in a pristine white handbag container.',
    details: ['Custom currency arrangement', 'Assorted gourmet chocolates', 'Reusable designer gift bag', 'Perfect for birthdays & milestones']
  },
  {
    id: '3',
    name: 'Deluxe Snack & Rose Gift Bouquet',
    category: 'bouquets',
    price: 7500,
    priceUSD: 58,
    image: '/assets/aistudio/image_a28a3246.png',
    description: 'A delightful combination of fresh red roses, white chrysanthemums, Dairyland chocolates, Oreo biscuits, Skittles, and crispy snacks.',
    details: ['Assorted chocolates & snacks', 'Fresh red roses & chrysanthemums', 'Bespoke celebration wrapping', 'Hand-delivered in Nakuru']
  },
  {
    id: '4',
    name: 'Allison & Simon Wedding Arch & Stage Setup',
    category: 'weddings',
    price: 85000,
    priceUSD: 650,
    image: '/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.22.57_PM__1__1972e107.jpeg',
    description: 'Complete luxury wedding stage and aisle styling featuring white floral pillars, gold monogram initials, and immaculate green-and-white drapery.',
    details: ['Full on-site setup in Nakuru & Kenya', 'Custom gold monogram design', 'Matching sweetheart table decor', 'Professional floral styling team']
  },
  {
    id: '5',
    name: 'Rustic Wooden A-Frame Wedding Arch',
    category: 'weddings',
    price: 45000,
    priceUSD: 350,
    image: '/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.23.21_PM__2__1be73f44.jpeg',
    description: 'A breathtaking bohemian wooden framework wedding arch adorned with fresh rose clusters, cascading tropical leaves, and cowhide rugs.',
    details: ['Handcrafted natural wood structure', 'Fresh rose and foliage clusters', 'Bohemian styling aesthetic', 'Ideal for garden and outdoor weddings']
  },
  {
    id: '6',
    name: 'Export Grade Kenyan Premium Roses (100 Stems)',
    category: 'export',
    price: 18000,
    priceUSD: 140,
    image: '/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.23.24_PM_969fa498.jpeg',
    description: 'Long-stemmed, vibrant grade-A roses grown in the rich volcanic soil around Nakuru. Perfect for international export, wholesalers, and grand events.',
    details: ['Length: 60-70cm head size', 'Cold chain packed for international transit', 'Minimum order: 1 box (100 stems)', 'Direct farm origin (Nakuru, Kenya)']
  }
];

const GALLERY_PHOTOS = [
  { title: 'Luxury Wedding Aisle & Stage Setup', img: '/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.22.57_PM__1__1972e107.jpeg', category: 'Weddings & Events' },
  { title: 'Wooden A-Frame Arch & Boho Decor', img: '/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.23.21_PM__2__1be73f44.jpeg', category: 'Weddings & Events' },
  { title: 'Red Rose Banquet Table Runner', img: '/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.23.21_PM__1__d697e012.jpeg', category: 'Weddings & Events' },
  { title: 'Allison & Simon Sunflower Head Table', img: '/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.23.22_PM_0e0b3df2.jpeg', category: 'Weddings & Events' },
  { title: '70th Birthday Celebration Floral Stand', img: '/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.22.58_PM__2__c8f5e397.jpeg', category: 'Weddings & Events' },
  { title: 'Vibrant Sunflower & Rose Outdoor Aisle', img: '/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.23.21_PM_3ddd1f2f.jpeg', category: 'Weddings & Events' },
  { title: 'Elegant Guest Table Styling', img: '/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.23.22_PM__1__128a3a58.jpeg', category: 'Weddings & Events' },
  { title: 'Wedding Stairs & Gold Centerpiece', img: '/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.22.57_PM_d71855b3.jpeg', category: 'Weddings & Events' }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'all' | 'bouquets' | 'weddings' | 'export'>('all');
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const [lastOrderUrl, setLastOrderUrl] = useState('');
  const [consultationBooked, setConsultationBooked] = useState(false);
  const [lastConsultUrl, setLastConsultUrl] = useState('');

  // Firebase Auth, Reviews, Live Gallery & Modals
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [liveReviews, setLiveReviews] = useState<LiveReview[]>([]);
  const [liveGalleryPosts, setLiveGalleryPosts] = useState<LiveGalleryPost[]>([]);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [isOwnerStudioOpen, setIsOwnerStudioOpen] = useState(false);
  const [quotaLimited, setQuotaLimited] = useState(false);
  const [shareToast, setShareToast] = useState(false);
  const [, setFatalError] = useState<Error | null>(null);

  // Consultation form state
  const [consultName, setConsultName] = useState('');
  const [consultPhone, setConsultPhone] = useState('');
  const [consultDate, setConsultDate] = useState('');
  const [consultType, setConsultType] = useState('Wedding & Event Floral Styling');
  const [consultError, setConsultError] = useState('');

  // Checkout form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('mpesa');
  const [checkoutError, setCheckoutError] = useState('');

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser || !currentUser.emailVerified) {
        setIsAdmin(false);
        return;
      }
      const emailLower = (currentUser.email || '').toLowerCase();
      if (ADMIN_EMAILS.includes(emailLower)) {
        setIsAdmin(true);
        return;
      }
      try {
        const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAdmin(adminSnap.exists());
      } catch {
        setIsAdmin(false);
      }
    });

    const isQuotaError = (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      return /quota|resource-exhausted/i.test(msg);
    };

    const reviewsQuery = query(
      collection(db, 'reviews'),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const unsubReviews = onSnapshot(
      reviewsQuery,
      (snapshot) => {
        setQuotaLimited(false);
        const items: LiveReview[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LiveReview, 'id'>),
        }));
        setLiveReviews(items);
      },
      (error) => {
        if (isQuotaError(error)) {
          setQuotaLimited(true);
          return;
        }
        setFatalError(() => {
          handleFirestoreError(error, OperationType.LIST, 'reviews');
          return null;
        });
      }
    );

    const galleryQuery = query(
      collection(db, 'galleryPosts'),
      orderBy('createdAt', 'desc'),
      limit(24)
    );
    const unsubGallery = onSnapshot(
      galleryQuery,
      (snapshot) => {
        setQuotaLimited(false);
        const posts: LiveGalleryPost[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LiveGalleryPost, 'id'>),
        }));
        setLiveGalleryPosts(posts);
      },
      (error) => {
        if (isQuotaError(error)) {
          setQuotaLimited(true);
          return;
        }
        setFatalError(() => {
          handleFirestoreError(error, OperationType.LIST, 'galleryPosts');
          return null;
        });
      }
    );

    return () => {
      unsubAuth();
      unsubReviews();
      unsubGallery();
    };
  }, []);

  const addToCart = (product: Product, qty: number = 1) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.product.id === product.id ? { ...item, quantity: item.quantity + qty } : item
        );
      }
      return [...prev, { product, quantity: qty }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.product.id === productId) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      }).filter(Boolean) as { product: Product; quantity: number }[];
    });
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleWhatsAppCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');
    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      setCheckoutError('Please fill in your name, phone number, and delivery address.');
      return;
    }

    const itemsSummary = cart.map(i => `${i.quantity}x ${i.product.name} (KES ${i.product.price * i.quantity})`).join('\n');
    const message = `Hello Amata Floral Muse! I would like to place an order:\n\n*Name:* ${customerName.trim()}\n*Phone:* ${customerPhone.trim()}\n*Address/Location:* ${customerAddress.trim()}\n*Payment:* ${paymentMethod.toUpperCase()}\n\n*Items:*\n${itemsSummary}\n\n*Total:* KES ${cartTotal.toLocaleString()}`;
    
    const url = `https://wa.me/254798501892?text=${encodeURIComponent(message)}`;
    setLastOrderUrl(url);
    openWhatsAppExternal(url);
    setOrderSubmitted(true);
  };

  const handleConsultationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setConsultError('');
    if (!consultName.trim() || !consultPhone.trim() || !consultDate) {
      setConsultError('Please fill in your name, phone number, and preferred date.');
      return;
    }
    const message = `Hello Amata Floral Muse, I would like to book a floral design consultation:\n\n*Name:* ${consultName.trim()}\n*Phone:* ${consultPhone.trim()}\n*Service:* ${consultType}\n*Preferred Date:* ${consultDate}`;
    const url = `https://wa.me/254798501892?text=${encodeURIComponent(message)}`;
    setLastConsultUrl(url);
    openWhatsAppExternal(url);
    setConsultationBooked(true);
  };

  const handleShareSite = async () => {
    const shareData = {
      title: 'Amata Floral Muse',
      text: 'Where every floral bloom tells a story. Nakuru, Kenya · Luxury floristry & event styling.',
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShareToast(true);
        setTimeout(() => setShareToast(false), 3500);
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setShareToast(true);
          setTimeout(() => setShareToast(false), 3500);
        } catch {
          // ignore
        }
      }
    }
  };

  const filteredProducts = activeTab === 'all' 
    ? PRODUCTS 
    : PRODUCTS.filter(p => p.category === activeTab);

  const combinedGallery = [
    ...liveGalleryPosts.map((post) => ({
      id: post.id,
      title: post.title,
      img: post.imageUrl,
      category: post.category,
      caption: post.caption,
      isLive: true,
    })),
    ...GALLERY_PHOTOS.map((item, idx) => ({
      id: `static-${idx}`,
      title: item.title,
      img: item.img,
      category: item.category,
      caption: '',
      isLive: false,
    })),
  ];

  return (
    <div className="min-h-screen overflow-x-clip bg-[#fafaf9] text-[#1c1917] selection:bg-[#831843] selection:text-white">
      {/* STICKY HEADER + MOBILE MENU WRAPPER */}
      <div className="sticky top-0 z-40 bg-[#fafaf9]/95 backdrop-blur-md border-b border-[#e7e5e4]">
        <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-3.5 sm:py-4 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark with Logo */}
          <a href="#" className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img 
              src="/assets/aistudio/amata_floral_muse_539a2df7.jpeg" 
              alt="Amata Floral Muse Logo" 
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover border border-[#831843]/30 shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <span className="text-sm sm:text-lg font-bold tracking-tight text-[#1c1917] whitespace-nowrap truncate block font-serif">
                AMATA FLORAL MUSE
              </span>
              <span className="text-[9px] sm:text-[10px] text-[#78716c] uppercase tracking-wider sm:tracking-widest block -mt-0.5 truncate font-sans">
                Nakuru · Est. 2024
              </span>
            </div>
          </a>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-[#44403c]">
            <a href="#collections" className="hover:text-[#831843] transition-colors whitespace-nowrap shrink-0">Collections</a>
            <a href="#gallery" className="hover:text-[#831843] transition-colors whitespace-nowrap shrink-0">Portfolio</a>
            <a href="#export" className="hover:text-[#831843] transition-colors whitespace-nowrap shrink-0">Export Desk</a>
            <a href="#consultation" className="hover:text-[#831843] transition-colors whitespace-nowrap shrink-0">Consultation</a>
            <a href="#about" className="hover:text-[#831843] transition-colors whitespace-nowrap shrink-0">Our Story</a>
          </nav>

          {/* Zone 3: Primary Action, Cart & Mobile Menu Toggle */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={handleShareSite}
              title="Share Amata Floral Muse"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-200 bg-gradient-to-r from-[#831843] to-[#581c87] rounded-full hover:opacity-95 transition-all shadow-sm cursor-pointer whitespace-nowrap border border-amber-400/30"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-300" />
              <span>Share</span>
            </button>

            <a 
              href="https://wa.me/254798501892" 
              target="_blank" 
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#831843] bg-[#831843]/10 rounded-full hover:bg-[#831843]/20 transition-colors whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>0798 501 892</span>
            </a>

            <button 
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsCartOpen(true);
              }}
              aria-label="Open shopping bag"
              className="relative flex items-center gap-2 px-3.5 sm:px-4 py-2 min-h-[40px] text-xs font-medium text-white bg-[#831843] rounded-full hover:bg-[#581c87] transition-colors whitespace-nowrap shadow-sm cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Bag</span>
              {cartItemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#1c1917] text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold tabular-nums">
                  {cartItemCount}
                </span>
              )}
            </button>

            <button 
              type="button"
              onClick={() => setMobileMenuOpen(prev => !prev)}
              className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#1c1917] hover:bg-stone-200/70 active:bg-stone-200 transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </header>

        {/* Mobile Menu Dropdown (Sticky with Header) */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#fafaf9] border-t border-[#e7e5e4] px-4 sm:px-6 py-4 space-y-4 shadow-xl max-h-[calc(100vh-4.5rem)] overflow-y-auto">
            <nav className="flex flex-col space-y-1 text-base font-medium text-[#44403c]">
              <a href="#collections" onClick={() => setMobileMenuOpen(false)} className="py-2.5 px-3 rounded-xl hover:bg-stone-100 hover:text-[#831843] transition-colors">Collections</a>
              <a href="#gallery" onClick={() => setMobileMenuOpen(false)} className="py-2.5 px-3 rounded-xl hover:bg-stone-100 hover:text-[#831843] transition-colors">Portfolio</a>
              <a href="#export" onClick={() => setMobileMenuOpen(false)} className="py-2.5 px-3 rounded-xl hover:bg-stone-100 hover:text-[#831843] transition-colors">Export Desk</a>
              <a href="#consultation" onClick={() => setMobileMenuOpen(false)} className="py-2.5 px-3 rounded-xl hover:bg-stone-100 hover:text-[#831843] transition-colors">Consultation</a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-2.5 px-3 rounded-xl hover:bg-stone-100 hover:text-[#831843] transition-colors">Our Story</a>
            </nav>
            <div className="pt-3 border-t border-[#e7e5e4] flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleShareSite();
                }}
                className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-amber-200 bg-gradient-to-r from-[#831843] to-[#581c87] rounded-xl transition-colors border border-amber-400/30 shadow-sm cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-amber-300" />
                <span>Share Amata Floral Muse</span>
              </button>
              <a 
                href="https://wa.me/254798501892" 
                target="_blank" 
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-white bg-[#831843] hover:bg-[#581c87] rounded-xl transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>WhatsApp: 0798 501 892</span>
              </a>
              <a 
                href="https://www.tiktok.com/@amatafloralmuse" 
                target="_blank" 
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1c1917] bg-stone-200/70 hover:bg-stone-200 rounded-xl transition-colors"
              >
                <Globe className="w-4 h-4 text-[#831843]" />
                <span>TikTok: @amatafloralmuse</span>
              </a>
            </div>
          </div>
        )}
      </div>

      {/* HERO SECTION - Sunset / Gold Themed Wedding Aisle */}
      <section className="relative min-h-[85vh] flex items-center justify-center px-5 sm:px-6 lg:px-12 py-20 overflow-hidden bg-[#1c1917] text-white">
        <div className="absolute inset-0 z-0">
          <img 
            src="/assets/aistudio/WhatsApp_Image_2026-12-04_at_12.23.21_PM_3ddd1f2f.jpeg" 
            alt="Amata Floral Muse Gold Sunset Wedding Aisle" 
            className="w-full h-full object-cover object-center opacity-85"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#1c1917]/55 via-[#1c1917]/45 to-[#1c1917]/90" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
          <div className="flex justify-center mb-2">
            <div className="relative p-1.5 rounded-full bg-gradient-to-tr from-amber-400 via-amber-200 to-[#831843] shadow-2xl animate-pulse">
              <img 
                src="/assets/aistudio/amata_floral_muse_539a2df7.jpeg" 
                alt="Amata Floral Muse Logo Emblem" 
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-2 border-white/90 shadow-inner"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight font-serif leading-[1.1] text-balance drop-shadow-md">
            Where every floral bloom tells a story.
          </h1>

          <p className="text-base sm:text-xl text-stone-100 font-light max-w-2xl mx-auto leading-relaxed drop-shadow-sm">
            Over 10 years of master floristry and event staging excellence. Breathtaking floral creations for weddings, corporate events, luxury bouquets, and export-grade fresh cut roses from Nakuru, Kenya.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <a 
              href="#collections"
              className="w-full sm:w-auto px-8 py-4 bg-[#831843] hover:bg-[#581c87] text-white font-medium rounded-full transition-all shadow-lg hover:shadow-xl text-center"
            >
              Explore Collections
            </a>
            <a 
              href="#gallery"
              className="w-full sm:w-auto px-8 py-4 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/30 font-medium rounded-full transition-all text-center flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4 text-amber-300" />
              <span>View Portfolio</span>
            </a>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-12 border-t border-white/10 text-left max-w-3xl mx-auto">
            <div>
              <p className="text-2xl font-bold font-serif text-amber-200">10+ Years</p>
              <p className="text-xs text-stone-400 mt-1">Professional Floristry</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-serif text-amber-200">100%</p>
              <p className="text-xs text-stone-400 mt-1">Farm Fresh Quality</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-serif text-amber-200">Global</p>
              <p className="text-xs text-stone-400 mt-1">Export Ready Standard</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-serif text-amber-200">Bespoke</p>
              <p className="text-xs text-stone-400 mt-1">Weddings & Events</p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED COLLECTIONS & SHOP */}
      <section id="collections" className="py-24 px-6 lg:px-12 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#831843] font-semibold mb-2">Curated Catalog</p>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#1c1917]">Floral Masterpieces & Collections</h2>
          </div>

          {/* Interactive Filter Tabs */}
          <div className="grid grid-cols-2 md:inline-flex md:items-center gap-1.5 bg-[#e7e5e4]/70 p-1.5 rounded-2xl w-full md:w-auto">
            {[
              { id: 'all', label: 'All Creations' },
              { id: 'bouquets', label: 'Luxury Bouquets' },
              { id: 'weddings', label: 'Weddings & Events' },
              { id: 'export', label: 'Export Roses' },
            ].map(tab => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 sm:px-4 py-2.5 text-xs font-medium rounded-xl transition-all whitespace-nowrap text-center cursor-pointer ${
                  activeTab === tab.id 
                    ? 'bg-white text-[#1c1917] shadow-sm font-semibold' 
                    : 'text-[#57534e] hover:text-[#1c1917]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredProducts.map(product => (
            <div 
              key={product.id}
              className="group bg-white rounded-2xl overflow-hidden border border-[#e7e5e4] hover:shadow-xl transition-all duration-300 flex flex-col"
            >
              <div 
                className="relative aspect-[4/3] overflow-hidden bg-stone-100 cursor-pointer"
                onClick={() => setSelectedProduct(product)}
              >
                {product.isVideo ? (
                  <video 
                    src={product.image}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 pointer-events-none"
                  />
                ) : (
                  <img 
                    src={product.image} 
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className="px-3 py-1 bg-white/90 backdrop-blur-md text-[11px] font-semibold uppercase tracking-wider text-[#831843] rounded-full shadow-sm">
                    {product.category}
                  </span>
                  {product.isVideo && (
                    <span className="px-2 py-1 bg-black/60 backdrop-blur-md text-[10px] text-white rounded-full flex items-center gap-1">
                      <Play className="w-2.5 h-2.5 fill-current" /> Video
                    </span>
                  )}
                </div>
              </div>

              <div className="p-6 flex flex-col flex-grow justify-between">
                <div>
                  <h3 
                    onClick={() => setSelectedProduct(product)}
                    className="text-lg font-serif font-bold text-[#1c1917] hover:text-[#831843] transition-colors cursor-pointer mb-2"
                  >
                    {product.name}
                  </h3>
                  <p className="text-sm text-[#78716c] line-clamp-2 mb-4">
                    {product.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#e7e5e4] flex items-center justify-between">
                  <div>
                    <span className="text-lg font-bold text-[#1c1917] tabular-nums">
                      KES {product.price.toLocaleString()}
                    </span>
                    <span className="text-xs text-[#78716c] block">
                      approx. ${product.priceUSD} USD
                    </span>
                  </div>

                  <button
                    onClick={() => addToCart(product)}
                    className="px-4 py-2.5 bg-[#1c1917] hover:bg-[#831843] text-white text-xs font-medium rounded-xl transition-colors flex items-center gap-2"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add to Bag</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PORTFOLIO GALLERY */}
      <section id="gallery" className="bg-[#f5f5f4] py-24 px-6 lg:px-12 border-y border-[#e7e5e4]">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <p className="text-xs uppercase tracking-widest text-[#831843] font-semibold">Portfolio Showcase</p>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#1c1917]">Masterpiece Event &amp; Wedding Stagings</h2>
            <p className="text-sm text-[#78716c]">Explore our signature event stagings, sunset-themed aisle arrangements, and recent live floral installations across Kenya.</p>
            {isAdmin && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setIsOwnerStudioOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#831843] hover:bg-[#581c87] text-white text-xs font-semibold rounded-xl transition-colors shadow-sm cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>Manage Live Photos</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {combinedGallery.map((item) => (
              <div key={item.id} className="group relative bg-white rounded-2xl overflow-hidden border border-[#e7e5e4] shadow-sm hover:shadow-xl transition-all flex flex-col">
                <div className="aspect-[4/3] overflow-hidden bg-stone-200 relative">
                  <img 
                    src={item.img} 
                    alt={item.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-2 bg-white flex-grow">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase tracking-wider text-[#831843] font-semibold block truncate">
                      {item.isLive ? `Recent · ${item.category}` : item.category}
                    </span>
                    <h4 className="text-xs font-serif font-bold text-[#1c1917] mt-0.5 line-clamp-1">{item.title}</h4>
                    {item.caption && (
                      <p className="text-[11px] text-[#78716c] mt-0.5 line-clamp-1">{item.caption}</p>
                    )}
                  </div>
                  <a 
                    href={`https://wa.me/254798501892?text=${encodeURIComponent(`Hello Amata Floral Muse, I loved "${item.title}" in your portfolio and would like to inquire.`)}`}
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-stone-100 hover:bg-[#831843] hover:text-white transition-colors text-stone-800 text-xs flex items-center gap-1 shrink-0"
                    title="Inquire on WhatsApp"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* EXPORT FRESH FLOWERS SECTION */}
      <section id="export" className="bg-[#831843] text-white py-24 px-6 lg:px-12 my-12 relative overflow-hidden">
        <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs font-medium text-amber-300">
              <Globe className="w-3.5 h-3.5" />
              <span>Nakuru & Kenya Global Export Desk</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-serif font-bold text-white leading-tight">
              Export-Grade Fresh Cut Flowers Direct From Nakuru
            </h2>

            <p className="text-stone-300 text-base leading-relaxed">
              Kenya is world-renowned for high-altitude roses and botanical blooms grown under equatorial sun and rich Rift Valley soils. Amata Floral Muse partners with premier horticulture growers in Nakuru to supply international florists, wholesalers, and event houses with farm-fresh export grade flowers.
            </p>

            <ul className="space-y-3 text-stone-200 text-sm">
              <li className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-amber-300 shrink-0" />
                <span>Rigorous cold chain management from greenhouse to air freight</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-amber-300 shrink-0" />
                <span>Comprehensive phytosanitary documentation and grading</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-amber-300 shrink-0" />
                <span>Custom stem lengths (40cm to 80cm) and bespoke color assortments</span>
              </li>
            </ul>

            <div className="pt-4">
              <a 
                href="https://wa.me/254798501892?text=Hello%20Amata%20Floral%20Muse,%20I%20would%20like%20to%20inquire%20about%20bulk%20flower%20export%20orders."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-3 px-6 py-3.5 bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold rounded-xl border border-white/15 transition-all shadow-lg hover:shadow-xl whitespace-nowrap"
              >
                <WhatsAppIcon className="w-5 h-5 shrink-0" />
                <span>Request Export via WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="bg-stone-900/90 p-8 rounded-3xl border border-stone-800 shadow-2xl space-y-6">
            <h3 className="text-2xl font-serif font-bold text-white">Bulk Export Quick Inquiry</h3>
            <p className="text-stone-400 text-xs">Fill in your specifications and connect instantly with our export coordinator.</p>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget as HTMLFormElement;
              const formData = new FormData(form);
              const text = `Export Inquiry:\nName: ${formData.get('name')}\nCompany: ${formData.get('company')}\nCountry: ${formData.get('country')}\nVarieties: ${formData.get('varieties')}\nQuantity: ${formData.get('qty')} stems`;
              openWhatsAppExternal(`https://wa.me/254798501892?text=${encodeURIComponent(text)}`);
            }} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">Your Name</label>
                  <input name="name" required placeholder="John Doe" className="w-full px-4 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:border-amber-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">Company / Organization</label>
                  <input name="company" placeholder="Floral Imports Ltd" className="w-full px-4 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:border-amber-400" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">Destination Country</label>
                  <input name="country" required placeholder="United Kingdom / UAE / USA" className="w-full px-4 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:border-amber-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">Estimated Quantity (Stems)</label>
                  <input name="qty" required placeholder="e.g., 1,000 stems" className="w-full px-4 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:border-amber-400" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">Preferred Varieties</label>
                <input name="varieties" placeholder="Red Roses, Spray Carnations, White Orchids" className="w-full px-4 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:border-amber-400" />
              </div>

              <button type="submit" className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-semibold rounded-xl transition-colors">
                Submit Export RFQ
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* FLORAL DESIGN CONSULTATION BOOKING */}
      <section id="consultation" className="py-24 px-6 lg:px-12 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-6">
            <p className="text-xs uppercase tracking-widest text-[#831843] font-semibold">Bespoke Styling</p>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#1c1917]">
              Book a Floral Design Consultation
            </h2>
            <p className="text-[#57534e] text-base leading-relaxed">
              Planning a wedding, corporate gala, or luxury event in Nakuru or across Kenya? Work directly with our master floral designer—backed by over 10 years of professional expertise—to bring your vision to life.
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-[#831843]/10 flex items-center justify-center text-[#831843] shrink-0 font-bold">1</div>
                <div>
                  <h4 className="font-serif font-bold text-[#1c1917]">Initial Concept & Vision</h4>
                  <p className="text-sm text-[#78716c]">Discuss theme, floral preferences, and venue spatial layout.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-[#831843]/10 flex items-center justify-center text-[#831843] shrink-0 font-bold">2</div>
                <div>
                  <h4 className="font-serif font-bold text-[#1c1917]">Sample Mockup & Proposal</h4>
                  <p className="text-sm text-[#78716c]">Receive a curated mood board and transparent itemized quotation.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-[#831843]/10 flex items-center justify-center text-[#831843] shrink-0 font-bold">3</div>
                <div>
                  <h4 className="font-serif font-bold text-[#1c1917]">Flawless Execution on Event Day</h4>
                  <p className="text-sm text-[#78716c]">Full on-site setup, styling, and breakdown by our professional team.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-[#e7e5e4] shadow-xl">
            {consultationBooked ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-serif font-bold text-[#1c1917]">Consultation Request Sent!</h3>
                <p className="text-sm text-[#78716c]">Thank you! Click below if WhatsApp did not open automatically to connect with our design lead.</p>
                <div className="flex flex-col sm:flex-row justify-center gap-3">
                  {lastConsultUrl && (
                    <a
                      href={lastConsultUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-2.5 bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-2"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>Open WhatsApp Chat</span>
                    </a>
                  )}
                  <button 
                    type="button"
                    onClick={() => setConsultationBooked(false)}
                    className="px-6 py-2.5 bg-[#1c1917] text-white text-xs font-medium rounded-xl cursor-pointer"
                  >
                    Book Another Session
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConsultationSubmit} className="space-y-4">
                <h3 className="text-xl font-serif font-bold text-[#1c1917] mb-2">Schedule Your Session</h3>
                {consultError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                    {consultError}
                  </p>
                )}
                
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">Full Name</label>
                  <input 
                    required 
                    value={consultName}
                    onChange={e => setConsultName(e.target.value)}
                    placeholder="Jane Wanjiku" 
                    className="w-full px-4 py-2.5 rounded-xl bg-[#fafaf9] border border-[#e7e5e4] text-[#1c1917] text-sm focus:outline-none focus:border-[#831843]" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">Phone Number (WhatsApp)</label>
                  <input 
                    required 
                    value={consultPhone}
                    onChange={e => setConsultPhone(e.target.value)}
                    placeholder="+254 7XX XXX XXX" 
                    className="w-full px-4 py-2.5 rounded-xl bg-[#fafaf9] border border-[#e7e5e4] text-[#1c1917] text-sm focus:outline-none focus:border-[#831843]" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">Service Type</label>
                  <select 
                    value={consultType}
                    onChange={e => setConsultType(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#fafaf9] border border-[#e7e5e4] text-[#1c1917] text-sm focus:outline-none focus:border-[#831843]"
                  >
                    <option value="Wedding & Event Floral Styling">Wedding & Event Floral Styling</option>
                    <option value="Corporate Gala & Event">Corporate Gala & Event</option>
                    <option value="Export Bulk Order">Export Bulk Order</option>
                    <option value="Bespoke Luxury Bouquet">Bespoke Luxury Bouquet</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">Preferred Date</label>
                  <input 
                    type="date"
                    required 
                    value={consultDate}
                    onChange={e => setConsultDate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#fafaf9] border border-[#e7e5e4] text-[#1c1917] text-sm focus:outline-none focus:border-[#831843]" 
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full py-3.5 bg-[#831843] hover:bg-[#581c87] text-white font-medium rounded-xl transition-colors shadow-md cursor-pointer"
                >
                  Book Consultation via WhatsApp
                </button>
                <p className="text-[11px] text-center text-[#78716c]">
                  By submitting, you agree to our{' '}
                  <button
                    type="button"
                    onClick={() => setLegalTab('privacy')}
                    className="text-[#831843] underline cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                  .
                </p>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ABOUT THE FOUNDER & 10+ YEARS EXPERIENCE */}
      <section id="about" className="bg-[#f5f5f4] py-24 px-6 lg:px-12 border-y border-[#e7e5e4]">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="relative aspect-[4/5] rounded-3xl overflow-hidden shadow-xl">
            <img 
              src="/assets/aistudio/amat_floral_founder_132f354c.jpeg" 
              alt="Amata Floral Muse Lead Designer" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-8">
              <div className="text-white">
                <p className="font-serif text-xl font-bold">Lead Floral Designer & Founder</p>
                <p className="text-xs text-stone-300">Over 10 Years Experience · Nakuru, Kenya</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <p className="text-xs uppercase tracking-widest text-[#831843] font-semibold">Our Philosophy</p>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#1c1917]">
              Where Every Bloom Tells a Story
            </h2>
            <p className="text-[#57534e] text-base leading-relaxed">
              Established in 2024 with over 10 years of professional floristry expertise in the heart of Nakuru, Kenya, Amata Floral Muse was born out of a profound passion for botanical artistry and storytelling. We believe flowers are nature’s poetry—expressing joy, romance, and celebration when words fall short.
            </p>
            <p className="text-[#57534e] text-base leading-relaxed">
              From crafting stunning sunset-themed wedding stages and bespoke gift bouquets to supplying export-grade fresh cut roses to international connoisseurs, our lead designer brings a decade of mastery, elegance, and uncompromising craftsmanship to every project.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6 pt-6 border-t border-[#d6d3d1]">
              <div className="space-y-1">
                <p className="text-lg sm:text-xl font-bold font-serif text-[#831843]">10+ Years</p>
                <p className="text-xs text-[#78716c]">Floristry Expertise</p>
              </div>
              <div className="space-y-1">
                <a href="tel:+254798501892" className="text-lg sm:text-xl font-bold font-serif text-[#831843] hover:underline tabular-nums whitespace-nowrap block">
                  0798 501 892
                </a>
                <p className="text-xs text-[#78716c]">Direct Order Line</p>
              </div>
              <div className="space-y-1">
                <p className="text-lg sm:text-xl font-bold font-serif text-[#831843]">Export Grade</p>
                <p className="text-xs text-[#78716c]">Kenyan Cut Blooms</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE CUSTOMER REVIEWS */}
      <CustomerReviewsSection
        user={user}
        isAdmin={isAdmin}
        reviews={liveReviews}
        quotaLimited={quotaLimited}
      />

      {/* FOOTER */}
      <footer className="bg-[#1c1917] text-white py-16 px-6 lg:px-12 border-t border-stone-800">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img 
                src="/assets/aistudio/amata_floral_muse_539a2df7.jpeg" 
                alt="Logo" 
                className="w-10 h-10 rounded-full object-cover border border-amber-400/40"
              />
              <span className="text-lg font-serif font-bold tracking-tight">AMATA FLORAL MUSE</span>
            </div>
            <p className="text-xs text-stone-400 leading-relaxed">
              Where every floral bloom tells a story. Over 10 years of professional floral design, bespoke event decor, and export-grade fresh cut flowers from Nakuru, Kenya.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-amber-300 mb-4">Quick Links</h4>
            <ul className="space-y-2.5 text-xs text-stone-300">
              <li><a href="#collections" className="hover:text-amber-300 transition-colors">Collections</a></li>
              <li><a href="#gallery" className="hover:text-amber-300 transition-colors">Portfolio Showcase</a></li>
              <li><a href="#export" className="hover:text-amber-300 transition-colors">Export Desk</a></li>
              <li><a href="#consultation" className="hover:text-amber-300 transition-colors">Design Consultation</a></li>
              <li><a href="#about" className="hover:text-amber-300 transition-colors">Our Story</a></li>
              <li><a href="#reviews" className="hover:text-amber-300 transition-colors">Client Reviews</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-amber-300 mb-4">Contact &amp; Policies</h4>
            <ul className="space-y-2.5 text-xs text-stone-300">
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Nakuru, Kenya</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-amber-300 shrink-0" />
                <a href="tel:+254798501892" className="hover:text-amber-300 transition-colors">0798 501 892</a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-amber-300 shrink-0" />
                <a href="mailto:amatafloralmuse@gmail.com" className="hover:text-amber-300 transition-colors">amatafloralmuse@gmail.com</a>
              </li>
              <li className="pt-2 border-t border-stone-800 flex flex-col items-start gap-2">
                <button type="button" onClick={() => setLegalTab('privacy')} className="hover:text-amber-300 transition-colors cursor-pointer">
                  Privacy Policy
                </button>
                <button type="button" onClick={() => setLegalTab('terms')} className="hover:text-amber-300 transition-colors cursor-pointer">
                  Terms of Service
                </button>
                <button type="button" onClick={() => setLegalTab('delivery')} className="hover:text-amber-300 transition-colors cursor-pointer">
                  Delivery &amp; Refund Policy
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-amber-300 mb-4">Export, Socials &amp; Studio</h4>
            <p className="text-xs text-stone-300 mb-4">
              Direct farm-to-air export inquiries, TikTok updates, and live gallery publishing.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleShareSite}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#831843] to-[#581c87] hover:opacity-95 text-amber-200 font-semibold rounded-xl text-xs transition-all border border-amber-400/30 shadow-sm cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Share Site</span>
              </button>
              <a 
                href="https://wa.me/254798501892?text=Hello%20Amata%20Floral%20Muse,%20I%20am%20interested%20in%20export%20flowers."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold rounded-xl text-xs transition-colors whitespace-nowrap"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>Chat on WhatsApp</span>
              </a>
              <a 
                href="https://www.tiktok.com/@amatafloralmuse"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-stone-800 text-white font-medium rounded-lg text-xs hover:bg-stone-700 transition-colors border border-stone-700"
              >
                <Globe className="w-3.5 h-3.5 text-amber-300" />
                <span>TikTok: @amatafloralmuse</span>
              </a>
              <button
                type="button"
                onClick={() => setIsOwnerStudioOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#831843]/30 hover:bg-[#831843] text-amber-200 hover:text-white font-medium rounded-lg text-xs transition-colors border border-[#831843]/60 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Owner Studio (Update Photos)</span>
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-400">
          <span>© {new Date().getFullYear()} AMATA FLORAL MUSE. All rights reserved. Nakuru, Kenya.</span>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setLegalTab('privacy')} className="hover:text-amber-300 transition-colors cursor-pointer">
              Privacy
            </button>
            <button type="button" onClick={() => setLegalTab('terms')} className="hover:text-amber-300 transition-colors cursor-pointer">
              Terms
            </button>
            <button type="button" onClick={() => setLegalTab('delivery')} className="hover:text-amber-300 transition-colors cursor-pointer">
              Delivery &amp; Refunds
            </button>
          </div>
        </div>
      </footer>

      {/* PRODUCT DETAIL MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-fadeIn">
            <div className="relative aspect-[16/9] bg-stone-100">
              {selectedProduct.isVideo ? (
                <video 
                  src={selectedProduct.image}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <img 
                  src={selectedProduct.image} 
                  alt={selectedProduct.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              )}
              <button 
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Close product details"
                className="absolute top-4 right-4 p-2 bg-white/90 rounded-full text-stone-800 hover:bg-white shadow-md transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <span className="text-xs uppercase tracking-wider text-[#831843] font-semibold">
                  {selectedProduct.category}
                </span>
                <h3 className="text-2xl font-serif font-bold text-[#1c1917] mt-1">
                  {selectedProduct.name}
                </h3>
                <p className="text-sm text-[#57534e] mt-2 leading-relaxed">
                  {selectedProduct.description}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#78716c]">Composition & Highlights</h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedProduct.details.map((detail, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-[#44403c]">
                      <CheckCircle className="w-3.5 h-3.5 text-[#831843] shrink-0" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#e7e5e4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-2xl font-bold text-[#1c1917] tabular-nums">
                    KES {selectedProduct.price.toLocaleString()}
                  </span>
                  <span className="text-xs text-[#78716c] block">
                    approx. ${selectedProduct.priceUSD} USD
                  </span>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button 
                    type="button"
                    onClick={() => {
                      addToCart(selectedProduct);
                      setSelectedProduct(null);
                    }}
                    className="flex-1 sm:flex-initial justify-center px-5 py-3 bg-[#1c1917] hover:bg-[#831843] text-white text-xs font-medium rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Bag</span>
                  </button>

                  <a 
                    href={`https://wa.me/254798501892?text=${encodeURIComponent(`Hello, I would like to order: ${selectedProduct.name} (KES ${selectedProduct.price})`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 sm:flex-initial justify-center px-5 py-3 bg-[#831843] hover:bg-[#581c87] text-white text-xs font-medium rounded-xl transition-colors flex items-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Order via WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SHOPPING CART / CHECKOUT DRAWER */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slideLeft">
            <div className="p-6 border-b border-[#e7e5e4] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#831843]" />
                <h3 className="text-lg font-serif font-bold text-[#1c1917]">Your Floral Bag ({cartItemCount})</h3>
              </div>
              <button 
                onClick={() => setIsCartOpen(false)}
                className="p-2 rounded-full hover:bg-stone-100 transition-colors text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-grow overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-16 space-y-4">
                  <Flower2 className="w-12 h-12 text-[#78716c] mx-auto opacity-40" />
                  <p className="text-sm text-[#78716c]">Your floral bag is currently empty.</p>
                  <button 
                    onClick={() => setIsCartOpen(false)}
                    className="px-6 py-2.5 bg-[#1c1917] text-white text-xs font-medium rounded-xl"
                  >
                    Explore Catalog
                  </button>
                </div>
              ) : orderSubmitted ? (
                <div className="text-center py-12 space-y-4">
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-serif font-bold text-[#1c1917]">Order Ready for WhatsApp!</h3>
                  <p className="text-xs text-[#78716c]">Thank you for ordering with Amata Floral Muse. If WhatsApp did not launch automatically, tap below to send your order details.</p>
                  <div className="flex flex-col gap-2.5">
                    {lastOrderUrl && (
                      <a
                        href={lastOrderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-6 py-3 bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-2"
                      >
                        <WhatsAppIcon className="w-4 h-4" />
                        <span>Send Order on WhatsApp</span>
                      </a>
                    )}
                    <button 
                      type="button"
                      onClick={() => {
                        setCart([]);
                        setOrderSubmitted(false);
                        setIsCartOpen(false);
                      }}
                      className="px-6 py-2.5 bg-[#1c1917] text-white text-xs font-medium rounded-xl cursor-pointer"
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    {cart.map(item => (
                      <div key={item.product.id} className="flex gap-4 pb-4 border-b border-[#e7e5e4]">
                        {item.product.isVideo ? (
                          <video 
                            src={item.product.image}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-16 h-16 rounded-xl object-cover shrink-0"
                          />
                        ) : (
                          <img 
                            src={item.product.image} 
                            alt={item.product.name}
                            className="w-16 h-16 rounded-xl object-cover shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <div className="flex-grow">
                          <h4 className="text-sm font-serif font-bold text-[#1c1917] line-clamp-1">{item.product.name}</h4>
                          <p className="text-xs text-[#78716c] tabular-nums">KES {item.product.price.toLocaleString()}</p>
                          <div className="flex items-center gap-3 mt-2">
                            <button 
                              type="button"
                              onClick={() => updateQuantity(item.product.id, -1)}
                              className="w-6 h-6 rounded-lg bg-stone-100 text-stone-800 flex items-center justify-center text-xs font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span className="text-xs font-medium tabular-nums">{item.quantity}</span>
                            <button 
                              type="button"
                              onClick={() => updateQuantity(item.product.id, 1)}
                              className="w-6 h-6 rounded-lg bg-stone-100 text-stone-800 flex items-center justify-center text-xs font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-6 space-y-4 border-t border-[#e7e5e4]">
                    <h4 className="text-sm font-serif font-bold text-[#1c1917]">Delivery &amp; Checkout Details</h4>
                    {checkoutError && (
                      <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                        {checkoutError}
                      </p>
                    )}
                    <form onSubmit={handleWhatsAppCheckout} className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-[#44403c] mb-1">Full Name</label>
                        <input 
                          required 
                          value={customerName}
                          onChange={e => setCustomerName(e.target.value)}
                          placeholder="Sarah Kimani" 
                          className="w-full px-3 py-2 rounded-xl bg-[#fafaf9] border border-[#e7e5e4] text-[#1c1917] text-xs focus:outline-none focus:border-[#831843]" 
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#44403c] mb-1">Phone Number (WhatsApp)</label>
                        <input 
                          required 
                          value={customerPhone}
                          onChange={e => setCustomerPhone(e.target.value)}
                          placeholder="+254 7XX XXX XXX" 
                          className="w-full px-3 py-2 rounded-xl bg-[#fafaf9] border border-[#e7e5e4] text-[#1c1917] text-xs focus:outline-none focus:border-[#831843]" 
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#44403c] mb-1">Delivery Address / Location in Nakuru</label>
                        <input 
                          required 
                          value={customerAddress}
                          onChange={e => setCustomerAddress(e.target.value)}
                          placeholder="Milimani, Nakuru / Export Address" 
                          className="w-full px-3 py-2 rounded-xl bg-[#fafaf9] border border-[#e7e5e4] text-[#1c1917] text-xs focus:outline-none focus:border-[#831843]" 
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#44403c] mb-1">Payment Method</label>
                        <select 
                          value={paymentMethod}
                          onChange={e => setPaymentMethod(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#fafaf9] border border-[#e7e5e4] text-[#1c1917] text-xs focus:outline-none focus:border-[#831843]"
                        >
                          <option value="mpesa">M-PESA (Lipia Na M-Pesa)</option>
                          <option value="cash_on_delivery">Cash on Delivery / Pickup</option>
                          <option value="bank_transfer">Direct Bank Transfer</option>
                          <option value="export_wire">International Wire Transfer (Export)</option>
                        </select>
                      </div>

                      <div className="pt-2 flex items-center justify-between font-serif font-bold text-base text-[#1c1917]">
                        <span>Total:</span>
                        <span className="tabular-nums">KES {cartTotal.toLocaleString()}</span>
                      </div>

                      <button 
                        type="submit"
                        className="w-full py-3.5 bg-[#831843] hover:bg-[#581c87] text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Checkout via WhatsApp (0798 501 892)</span>
                      </button>

                      <p className="text-[11px] text-center text-[#78716c]">
                        Protected under our{' '}
                        <button
                          type="button"
                          onClick={() => setLegalTab('privacy')}
                          className="text-[#831843] underline cursor-pointer"
                        >
                          Privacy Policy
                        </button>
                        {' '}&amp;{' '}
                        <button
                          type="button"
                          onClick={() => setLegalTab('delivery')}
                          className="text-[#831843] underline cursor-pointer"
                        >
                          Delivery Guarantee
                        </button>
                        .
                      </p>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LEGAL & STORE POLICIES MODAL */}
      <LegalModal
        activeTab={legalTab}
        onChangeTab={(tab) => setLegalTab(tab)}
        onClose={() => setLegalTab(null)}
      />

      {/* OWNER PHOTO STUDIO MODAL */}
      <OwnerStudioModal
        isOpen={isOwnerStudioOpen}
        onClose={() => setIsOwnerStudioOpen(false)}
        user={user}
        isAdmin={isAdmin}
        livePosts={liveGalleryPosts}
        quotaLimited={quotaLimited}
      />

      {/* FLOATING PREMIUM SHARE BUTTON / TOAST */}
      <div className="fixed bottom-6 left-6 z-40 flex items-center gap-3">
        <button
          type="button"
          onClick={handleShareSite}
          aria-label="Share Amata Floral Muse"
          className="group flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-[#831843] via-[#6b21a8] to-[#581c87] text-amber-200 hover:text-white rounded-full shadow-2xl hover:scale-105 transition-all border border-amber-400/50 cursor-pointer font-medium text-xs backdrop-blur-md"
        >
          <div className="w-7 h-7 rounded-full bg-amber-400/20 flex items-center justify-center text-amber-300 group-hover:rotate-12 transition-transform">
            <Share2 className="w-3.5 h-3.5" />
          </div>
          <span className="font-serif tracking-wide hidden sm:inline">Share Amata Floral Muse</span>
        </button>

        {shareToast && (
          <div className="flex items-center gap-2 bg-[#1c1917] text-amber-200 px-4 py-2.5 rounded-2xl shadow-2xl border border-amber-400/40 text-xs animate-fadeIn">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Link copied to clipboard! Ready to share.</span>
          </div>
        )}
      </div>
    </div>
  );
}
