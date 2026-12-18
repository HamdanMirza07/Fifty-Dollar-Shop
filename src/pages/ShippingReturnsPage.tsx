import { Link } from 'react-router-dom';
import { Banknote, Gift, PackageCheck, RotateCcw, Truck } from 'lucide-react';
import { PolicyLayout, type PolicySectionLink } from '../components/PolicyLayout';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';

const SECTIONS: PolicySectionLink[] = [
  { id: 'shipping', title: '5–8 Day Delivery & Free US Shipping' },
  { id: 'payments', title: 'Stripe Card Checkout & Apple Pay' },
  { id: 'returns', title: '30-Day Prepaid Easy Returns' },
  { id: 'corporate-gifting', title: 'Corporate & Batch Gifting' },
];

export function ShippingReturnsPage() {
  const { formatPrice } = useCart();
  const { storeSettings } = useStore();

  return (
    <PolicyLayout
      title="Shipping & Returns"
      seoTitle="Shipping & Returns | 100% Free US Shipping – Fifty Dollar Shop"
      eyebrow="Logistics & Guarantees · Fifty Dollar Shop"
      subtitle="Every product is $50 flat with free shipping across the USA. Orders ship in 0–1 business days (handling) with 5–7 business days transit for a 5–8 business day total delivery, plus a 30-day return window."
      effectiveDate="December 18, 2026"
      canonicalPath="/shipping-and-returns"
      seoDescription="Free shipping on every $50 order across the USA: 0–1 business days handling, 5–7 business days transit (5–8 business days delivery), and 30-day returns at Fifty Dollar Shop."
      sections={SECTIONS}
    >
      {/* 3 Promise Highlight Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <Truck className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            100% Free Shipping
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Every order ships free anywhere in the USA—whether you order one {formatPrice(50, { compact: true })} item or more.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <PackageCheck className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            5–8 Business Day Delivery
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            0–1 business days handling and 5–7 business days transit across the USA.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <RotateCcw className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            30-Day Easy Returns
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            You have 30 days from delivery to return an item in its original condition for a refund.
          </p>
        </div>
      </div>

      {/* Detailed Sections */}
      <article className="space-y-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-9">
        <section id="shipping" className="scroll-mt-28">
          <h2 className="font-display text-xl font-bold text-slate-950">
            01. Dispatch &amp; 100% Free USA Shipping
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
            <p>
              Every product is $50 flat, and shipping is completely free on all USA orders. Orders have 0–1 business days handling time and 5–7 business days transit time, for a total estimated delivery window of 5–8 business days with tracking emailed upon dispatch. Questions about an order? Contact{' '}
              <a
                href="mailto:support@fiftydollarshop.com"
                className="font-semibold text-[#0047B3] underline decoration-[#0047B3]/40 underline-offset-2"
              >
                support@fiftydollarshop.com
              </a>
              .
            </p>
            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
              <div className="rounded-xl border border-[#0047B3]/30 bg-[#EEF4FF]/60 p-4">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#0047B3]">
                  Handling &amp; Transit
                </p>
                <p className="mt-1 font-display text-sm font-bold text-slate-950">
                  5–8 Business Days Delivery — {formatPrice(0)}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  0–1 business days handling + 5–7 business days transit anywhere in the USA.
                </p>
              </div>
              <div className="rounded-xl border border-[#0047B3]/30 bg-[#EEF4FF]/60 p-4">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#0047B3]">
                  Every USA Order
                </p>
                <p className="mt-1 font-display text-sm font-bold text-slate-950">
                  Free Tracked US Shipping — {formatPrice(0)}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Free shipping on all USA orders across every quantity—just {formatPrice(50)} flat per item.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="payments" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <div className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-[#0047B3]" />
            <h2 className="font-display text-xl font-bold text-slate-950">
              02. Encrypted Stripe Card Payments
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Checkout is powered exclusively by Stripe ({storeSettings.cardProviderLabel}), supporting Visa, Mastercard, American Express, Apple Pay, and Google Pay. Card credentials are processed strictly on Stripe&rsquo;s PCI-DSS Level 1 infrastructure and orders are confirmed automatically upon payment verification.
          </p>
        </section>

        <section id="returns" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            03. 30-Day Prepaid Easy Returns
          </h2>
          <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
            <p>
              Live with your object for up to 30 days. If the weight, fit, sound profile, or scent isn’t right for you, initiate a return through Studio Care:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Email{' '}
                <a
                  href="mailto:support@fiftydollarshop.com?subject=Return%20Label%20Request"
                  className="font-semibold text-[#0047B3] underline decoration-[#0047B3]/40 underline-offset-2 hover:text-[#EA580C]"
                >
                  support@fiftydollarshop.com
                </a>{' '}
                or message via Contact Us with your order number.
              </li>
              <li>Receive a prepaid drop-off return label within 4 business hours.</li>
              <li>Pack the unused item inside its original packaging with all accessories and tags intact.</li>
              <li>Full $50.00 per-item refunds issue back to your original payment method within 3 business days of parcel scan.</li>
            </ul>
          </div>
        </section>

        <section id="corporate-gifting" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-[#0047B3]" />
            <h2 className="font-display text-xl font-bold text-slate-950">
              04. Corporate &amp; Batch Gifting
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Outfitting a team, client event, or holiday gift batch? Because every item across all store collections sits at a predictable $50.00 price per recipient, ordering mixed bundles of 10+ units includes coordinated gift packaging and consolidated express shipping.
          </p>
          <div className="mt-4">
            <Link
              to="/contact"
              className="inline-flex min-h-[40px] items-center rounded-xl bg-[#0047B3] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#021B4D]"
            >
              Inquire About Team &amp; Gift Orders
            </Link>
          </div>
        </section>
      </article>
    </PolicyLayout>
  );
}
