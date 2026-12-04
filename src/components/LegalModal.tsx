import React from 'react';
import { X, ShieldCheck, FileText, Truck } from 'lucide-react';

export type LegalTab = 'privacy' | 'terms' | 'delivery';

interface LegalModalProps {
  activeTab: LegalTab | null;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
}

export function LegalModal({ activeTab, onChangeTab, onClose }: LegalModalProps) {
  if (!activeTab) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Legal and Store Policies"
    >
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden border border-[#e7e5e4]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#e7e5e4] flex items-center justify-between gap-4 bg-[#fafaf9]">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-[#831843] font-semibold">
              Amata Floral Muse · Policies
            </p>
            <h3 className="text-xl font-serif font-bold text-[#1c1917]">
              Privacy, Terms &amp; Perishable Delivery Standards
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy dialog"
            className="p-2 rounded-full hover:bg-stone-200/70 text-stone-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-4 pb-3 border-b border-[#e7e5e4] flex flex-wrap gap-2 bg-white">
          <button
            type="button"
            onClick={() => onChangeTab('privacy')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'privacy'
                ? 'bg-[#831843] text-white shadow-sm'
                : 'bg-stone-100 text-[#44403c] hover:bg-stone-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Privacy Policy</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('terms')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'terms'
                ? 'bg-[#831843] text-white shadow-sm'
                : 'bg-stone-100 text-[#44403c] hover:bg-stone-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Terms of Service</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('delivery')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'delivery'
                ? 'bg-[#831843] text-white shadow-sm'
                : 'bg-stone-100 text-[#44403c] hover:bg-stone-200'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Delivery &amp; Refund Policy</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-5 text-sm text-[#44403c] leading-relaxed">
          {activeTab === 'privacy' && (
            <>
              <div>
                <h4 className="font-serif font-bold text-lg text-[#1c1917] mb-1">
                  Privacy Policy (Kenya Data Protection Act Compliant)
                </h4>
                <p className="text-xs text-[#78716c]">
                  Effective Date: December 2024 · Operated by Amata Floral Muse, Nakuru, Kenya
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">1. Information We Collect</h5>
                <p>
                  When you place an order, submit an export RFQ, or request a design consultation, you voluntarily provide your name, phone number, delivery location, and event preferences directly via WhatsApp (+254 798 501 892) or email (amatafloralmuse@gmail.com).
                </p>
                <p>
                  When you choose to leave a verified customer review on our website, we use Google Sign-In (Firebase Authentication) to verify your identity and prevent spam. We store only the display name you choose to publish, your location or event role, your star rating, your review message, and your Firebase account identifier. Your private email address is never displayed publicly on your review.
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">2. How We Use Your Information</h5>
                <ul className="list-disc pl-5 space-y-1">
                  <li>To prepare, deliver, and confirm luxury floral arrangements and event setups in Nakuru and across Kenya.</li>
                  <li>To coordinate international phytosanitary documentation and cold-chain logistics for export clients.</li>
                  <li>To display genuine, verified client testimonials and keep our live portfolio current.</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">3. Data Sharing &amp; Storage</h5>
                <p>
                  We never sell, rent, or trade client personal data to third parties. Order messages sent via WhatsApp are governed by Meta&apos;s WhatsApp privacy standards, and review/portfolio records are securely stored on Google Cloud Firestore with strict access rules.
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">4. Your Rights &amp; Contact</h5>
                <p>
                  You may edit or delete any review you submitted directly from the Reviews section while signed in, or contact us at{' '}
                  <a href="mailto:amatafloralmuse@gmail.com" className="text-[#831843] underline">
                    amatafloralmuse@gmail.com
                  </a>{' '}
                  or <span className="font-medium">0798 501 892</span> to request removal or correction of your personal details.
                </p>
              </div>
            </>
          )}

          {activeTab === 'terms' && (
            <>
              <div>
                <h4 className="font-serif font-bold text-lg text-[#1c1917] mb-1">
                  Terms of Service
                </h4>
                <p className="text-xs text-[#78716c]">
                  Amata Floral Muse · Floristry, Event Styling &amp; Cut Flower Exports
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">1. Pricing &amp; Payments</h5>
                <p>
                  Catalog prices are listed in Kenyan Shillings (KES) with approximate USD equivalents for international buyers. Accepted payment methods include Lipa na M-PESA, direct bank transfer, cash on delivery/pickup (for qualifying local bouquets), and international wire transfer for export consignments.
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">2. Event &amp; Wedding Bookings</h5>
                <p>
                  Wedding and large-scale event staging dates are reserved upon confirmation of your design proposal and booking deposit. Changes to guest count, venue, or floral palette should be communicated at least 14 days prior to the event date so farm allocations can be secured.
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">3. Natural Floral Variations</h5>
                <p>
                  Fresh flowers are living botanical products. While we strive to match every bouquet and event mockup faithfully, minor seasonal variations in bloom shade or stem availability may require substitution with blooms of equal or greater luxury value.
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">4. International Export Orders</h5>
                <p>
                  Export consignments require confirmed phytosanitary clearance, minimum box quantities (starting at 100 stems), and advance payment confirmation prior to air-freight dispatch from Kenya.
                </p>
              </div>
            </>
          )}

          {activeTab === 'delivery' && (
            <>
              <div>
                <h4 className="font-serif font-bold text-lg text-[#1c1917] mb-1">
                  Delivery, Freshness &amp; Refund Policy
                </h4>
                <p className="text-xs text-[#78716c]">
                  Same-Day Nakuru Dispatch &amp; Kenya-Wide Event Logistics
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">1. Local &amp; Nationwide Delivery</h5>
                <p>
                  Hand-tied bouquets and gift baskets ordered before 2:00 PM EAT qualify for same-day delivery within Nakuru and surrounding areas. Custom wedding and corporate installations are delivered and staged on-site across Kenya by our professional team.
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">2. Perishable Goods &amp; Freshness Guarantee</h5>
                <p>
                  Because fresh cut flowers and gift hampers containing perishable treats are custom-crafted to order, they cannot be returned once delivered in good condition. However, we guarantee farm-fresh quality upon arrival.
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">3. Damaged or Incorrect Orders</h5>
                <p>
                  If your blooms arrive damaged or do not match your confirmed order, please notify us via WhatsApp at <span className="font-medium">0798 501 892</span> with clear photos within <span className="font-medium">24 hours of delivery</span>. We will promptly arrange a complimentary replacement bouquet or fair resolution.
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="font-semibold text-[#1c1917]">4. Cancellations</h5>
                <p>
                  Standard bouquet orders cancelled at least 24 hours before scheduled delivery are eligible for full credit or refund. Custom money/gift bouquets and reserved event installations incur sourcing costs once materials are procured.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#e7e5e4] bg-[#fafaf9] flex items-center justify-between gap-4">
          <span className="text-xs text-[#78716c]">
            Questions? Call or WhatsApp 0798 501 892
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-[#1c1917] hover:bg-[#831843] text-white text-xs font-medium rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
