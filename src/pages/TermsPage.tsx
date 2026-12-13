import { Link } from 'react-router-dom';
import { Award, BadgeCheck, Scale } from 'lucide-react';
import { PolicyLayout, type PolicySectionLink } from '../components/PolicyLayout';

const SECTIONS: PolicySectionLink[] = [
  { id: 'acceptance', title: 'Acceptance of Terms' },
  { id: 'flat-pricing', title: 'The $50.00 Flat Pricing Rule' },
  { id: 'orders-dispatch', title: 'Orders, Payments & Dispatch' },
  { id: 'warranty-returns', title: '30-Day Trial & 24-Month Warranty' },
  { id: 'intellectual-property', title: 'Intellectual Property & Content' },
  { id: 'liability-law', title: 'Limitation of Liability & Governing Law' },
];

export function TermsPage() {
  return (
    <PolicyLayout
      title="Terms & Conditions"
      eyebrow="Storefront Agreement · Fifty Dollar Shop"
      subtitle="Clear, plain-language terms governing your use of the Fifty Dollar Shop storefront, $50.00 flat pricing, payments, shipping, and studio hardware coverage."
      effectiveDate="December 1, 2026"
      canonicalPath="/terms-and-conditions"
      seoDescription="Review the Terms and Conditions for Fifty Dollar Shop including $50 flat pricing, express shipping thresholds, Stripe and Wise / NayaPay payments, and 24-month warranty coverage."
      sections={SECTIONS}
    >
      {/* Quick Terms Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <BadgeCheck className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            $50.00 Transparent Price
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Every core product release is priced at $50.00 flat with zero hidden markups.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <Award className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            24-Month Coverage
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Every mechanical, acoustic, leather, ceramic, and lighting release includes 2-year warranty.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <Scale className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            Plain-Language Fairness
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            No surprise subscription traps, restocking fees, or concealed checkout surcharges.
          </p>
        </div>
      </div>

      {/* Terms Body */}
      <article className="space-y-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-9">
        <section id="acceptance" className="scroll-mt-28">
          <h2 className="font-display text-xl font-bold text-slate-950">
            01. Acceptance of Terms
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            By accessing or placing an order through Fifty Dollar Shop, you agree to be bound by these Terms &amp; Conditions, our{' '}
            <Link to="/privacy-policy" className="font-semibold text-[#0047B3] hover:underline">
              Privacy Policy
            </Link>
            , and our{' '}
            <Link to="/shipping-and-returns" className="font-semibold text-[#0047B3] hover:underline">
              Shipping &amp; Returns Policy
            </Link>
            . You confirm that you are at least 18 years old or ordering with the consent of a parent or legal guardian, and that all delivery details supplied at checkout are accurate.
          </p>
        </section>

        <section id="flat-pricing" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            02. The $50.00 Flat Pricing Rule
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
            <p>
              All core catalog editions on Fifty Dollar Shop are priced uniformly at <strong className="font-mono text-slate-900">$50.00 USD</strong> per unit regardless of finish or variant. Comparable retail figures displayed alongside products represent verified market benchmarks for equivalent materials (such as 316L stainless steel cases, beryllium-coated drivers, or full-grain pebble leather) sold through traditional multi-tier retail channels.
            </p>
            <p>
              Orders of $100.00 or more (2 or more objects) automatically qualify for complimentary express courier shipping. Single-item orders under $100.00 incur a flat standard shipping fee disclosed clearly prior to checkout confirmation.
            </p>
          </div>
        </section>

        <section id="orders-dispatch" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            03. Orders, Payments &amp; Dispatch
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
            <li>We accept major credit/debit cards and digital wallets via Stripe Checkout as well as direct Wise / NayaPay transfers.</li>
            <li>In-stock releases dispatch within 24 business hours. Limited-run drops are allocated on a first-completed-order basis.</li>
            <li>We reserve the right to cancel or refund orders flagged for automated bot bulk-buying, mismatched fraud checks, or obvious pricing/system errors.</li>
          </ul>
        </section>

        <section id="warranty-returns" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            04. 30-Day Trial &amp; 24-Month Warranty
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Every object may be returned within 30 calendar days of delivery in clean, original condition with packaging for a full $50.00 per-item refund with zero restocking fees. Additionally, every hardware object carries a 24-month studio warranty covering manufacturing defects, watch movements, wireless drivers, hardware clasps, and LED arrays. Normal cosmetic patina or accidental breakage is excluded. See full terms on our{' '}
            <Link to="/shipping-and-returns" className="font-semibold text-[#0047B3] hover:underline">
              Shipping &amp; Returns
            </Link>{' '}
            page.
          </p>
        </section>

        <section id="intellectual-property" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            05. Intellectual Property &amp; Content
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            All product photography, industrial designs, brand marks, specifications, and editorial copy displayed on Fifty Dollar Shop belong to Fifty Dollar Shop and its manufacturing partners. You may not reproduce, scrape, or commercially redistribute product assets without prior written consent.
          </p>
        </section>

        <section id="liability-law" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            06. Limitation of Liability &amp; Governing Law
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            To the fullest extent permitted by applicable law, Fifty Dollar Shop’s aggregate liability for any claim arising from an order or product shall not exceed the purchase price actually paid for the product in question. These terms are governed by applicable consumer protection and commercial statutes, and any unresolved disputes will be addressed first in good faith through{' '}
            <Link to="/contact" className="font-semibold text-[#0047B3] hover:underline">
              Studio Care
            </Link>
            .
          </p>
        </section>
      </article>
    </PolicyLayout>
  );
}
