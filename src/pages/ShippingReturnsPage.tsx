import { Link } from 'react-router-dom';
import { Banknote, Gift, PackageCheck, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { PolicyLayout, type PolicySectionLink } from '../components/PolicyLayout';

const SECTIONS: PolicySectionLink[] = [
  { id: 'shipping', title: '24h Dispatch & Free Express ($100+)' },
  { id: 'payments', title: 'Stripe & Wise / NayaPay Payments' },
  { id: 'returns', title: '30-Day Prepaid Easy Returns' },
  { id: 'warranty', title: '24-Month Studio Hardware Warranty' },
  { id: 'corporate-gifting', title: 'Corporate & Batch Gifting' },
];

export function ShippingReturnsPage() {
  return (
    <PolicyLayout
      title="Shipping, Returns & Warranty"
      eyebrow="Logistics & Guarantees · Fifty Dollar Shop"
      subtitle="Every $50 object is dispatched within 24 business hours, backed by a 30-day prepaid return window and 24-month hardware warranty."
      effectiveDate="December 1, 2026"
      canonicalPath="/shipping-and-returns"
      seoDescription="Learn about Fifty Dollar Shop's 24-hour dispatch, free express delivery on $100+ orders, Stripe and Wise / NayaPay payments, 30-day returns, and 24-month studio warranty."
      sections={SECTIONS}
    >
      {/* 4 Promise Highlight Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <Truck className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            Free Express $100+
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Automatically unlocked when adding 2 or more $50 items to your bag.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <PackageCheck className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            24-Hour Dispatch
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            In-stock releases are packed and handed to couriers within one business day.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <RotateCcw className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            30-Day Easy Returns
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Prepaid return label included with zero restocking fees.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <ShieldCheck className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            24-Month Warranty
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Full studio replacement or repair guarantee on core hardware &amp; craft.
          </p>
        </div>
      </div>

      {/* Detailed Sections */}
      <article className="space-y-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-9">
        <section id="shipping" className="scroll-mt-28">
          <h2 className="font-display text-xl font-bold text-slate-950">
            01. 24h Dispatch &amp; Free Express ($100+)
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
            <p>
              Orders placed Monday through Saturday before 2:00 PM studio time leave our fulfillment hub the same or next business day with full tracking links emailed immediately upon courier scan.
            </p>
            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFD] p-4">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-slate-500">
                  Single Item ($50.00)
                </p>
                <p className="mt-1 font-display text-sm font-bold text-slate-950">
                  Standard Tracked Courier (3–5 Business Days)
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Flat $6.00 standard parcel fee displayed cleanly at checkout.
                </p>
              </div>
              <div className="rounded-xl border border-[#0047B3]/30 bg-[#EEF4FF]/60 p-4">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#0047B3]">
                  2+ Items ($100.00+)
                </p>
                <p className="mt-1 font-display text-sm font-bold text-slate-950">
                  Complimentary Express Air (1–3 Business Days)
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  $0.00 express priority shipping automatically applied in your bag.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="payments" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <div className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-[#0047B3]" />
            <h2 className="font-display text-xl font-bold text-slate-950">
              02. Stripe &amp; Wise / NayaPay Payments
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Checkout supports encrypted card and wallet payments via Stripe Checkout as well as direct Wise / NayaPay transfers (WISE / NAYAPAY · Account Holder: HAMDAN MIRZA · Account Number: 03036001701). Please include your Order # in your Wise / NayaPay transfer memo so dispatch verification completes immediately.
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
              <li>Pack the clean item inside its original studio box or sleeve (opened fragrance bottles must retain at least 95% volume).</li>
              <li>Full $50.00 per-item refunds issue back to your original payment method within 3 business days of parcel scan.</li>
            </ul>
          </div>
        </section>

        <section id="warranty" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            04. 24-Month Studio Hardware Warranty
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Every object ships with a two-year studio hardware guarantee covering quartz watch movements and crown seals, wireless ANC acoustic drivers and USB-C charging ports, solid brass bag clasps and YKK Excella tracks, thermal ceramic glazing defects, and cordless lamp LED/battery assemblies. Should a covered part fail, we ship a replacement unit free of charge.
          </p>
        </section>

        <section id="corporate-gifting" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-[#0047B3]" />
            <h2 className="font-display text-xl font-bold text-slate-950">
              05. Corporate &amp; Batch Gifting
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Outfitting a design team, client summit, or holiday gift batch? Because every item across all six categories sits at a predictable $50.00 budget per recipient, ordering mixed bundles of 10+ units includes complimentary gift wrapping and consolidated express shipping.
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
