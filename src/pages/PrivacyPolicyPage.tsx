import { Link } from 'react-router-dom';
import { Lock, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import { PolicyLayout, type PolicySectionLink } from '../components/PolicyLayout';

const SECTIONS: PolicySectionLink[] = [
  { id: 'overview', title: 'Studio Privacy Commitment' },
  { id: 'information-collected', title: 'Information We Collect' },
  { id: 'how-we-use-data', title: 'How We Use Your Information' },
  { id: 'payments-security', title: 'Payment Security & Encryption' },
  { id: 'data-sharing', title: 'Third-Party Partners & No Resale' },
  { id: 'your-rights', title: 'Retention & Your Privacy Rights' },
];

export function PrivacyPolicyPage() {
  return (
    <PolicyLayout
      title="Privacy Policy"
      eyebrow="Data Stewardship · Fifty Dollar Shop"
      subtitle="We collect only the information required to craft, dispatch, and support your $50.00 studio objects—never sold, rented, or traded to third-party data brokers."
      effectiveDate="December 1, 2026"
      canonicalPath="/privacy-policy"
      seoDescription="Read the Fifty Dollar Shop Privacy Policy detailing how order, account, and payment data are protected and never sold."
      sections={SECTIONS}
    >
      {/* Highlight Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <Lock className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            256-Bit SSL Security
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            All checkout and account connections are encrypted end-to-end.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <ShieldCheck className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            Zero Data Brokerage
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            We never sell or monetize customer emails, order histories, or profiles.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <UserCheck className="h-5 w-5 text-[#0047B3]" />
          <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
            Full Deletion Control
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Request export or permanent deletion of your account data anytime.
          </p>
        </div>
      </div>

      {/* Policy Clauses */}
      <article className="space-y-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-9">
        <section id="overview" className="scroll-mt-28">
          <h2 className="font-display text-xl font-bold text-slate-950">
            01. Studio Privacy Commitment
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Fifty Dollar Shop (“we”, “our”, or “Studio”) respects your privacy and limits personal data collection to the operational essentials needed to fulfill orders, verify warranty claims, and improve site performance. This policy explains what information we gather when you visit or purchase from our storefront, how we safeguard it, and how you can exercise control over your records.
          </p>
        </section>

        <section id="information-collected" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            02. Information We Collect
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
            <p>Depending on how you interact with Fifty Dollar Shop, we may collect:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="text-slate-900">Order &amp; Fulfillment Details:</strong> Full name, shipping address, billing address, email address, and phone number required for courier handoff and order confirmation.
              </li>
              <li>
                <strong className="text-slate-900">Member Sign-In &amp; Preferences:</strong> Account email, saved wishlist objects, shopping bag contents, and preferred studio region stored cleanly in browser storage for continuity across visits.
              </li>
              <li>
                <strong className="text-slate-900">Studio Care Messages:</strong> Any inquiry, warranty serial verification, or feedback submitted through our Contact Us form or email desk.
              </li>
              <li>
                <strong className="text-slate-900">Technical Session Signals:</strong> Essential cookies and browser storage tokens needed to keep your bag intact and guard against automated fraud. For full details, review our{' '}
                <Link to="/cookie-policy" className="font-semibold text-[#0047B3] hover:underline">
                  Cookie Policy
                </Link>
                .
              </li>
            </ul>
          </div>
        </section>

        <section id="how-we-use-data" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            03. How We Use Your Information
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
            <li>Process, pack, and dispatch your $50.00 objects within our 24-hour studio shipping window.</li>
            <li>Send real-time dispatch confirmations, courier tracking numbers, and prepaid return labels when requested.</li>
            <li>Administer our 24-month hardware warranty and 30-day no-questions trial guarantees.</li>
            <li>Send product drop alerts or newsletters strictly when you opt in—with one-click unsubscribe in every email.</li>
          </ul>
        </section>

        <section id="payments-security" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            04. Payment Security &amp; Encryption
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Card payments (Visa, Mastercard, American Express, Apple Pay) are tokenized over 256-bit TLS/SSL channels via PCI-DSS Level 1 compliant processors. Fifty Dollar Shop never stores raw credit card numbers or security codes on our own servers. Orders paid via Wise / NayaPay transfer record only your order reference memo and delivery contact details for fulfillment verification.
          </p>
        </section>

        <section id="data-sharing" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            05. Third-Party Partners &amp; No Resale
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            We share limited fulfillment details exclusively with trusted logistics carriers (to deliver parcels to your door) and regulated payment processors (to clear transactions). We do not sell, lease, or disclose customer lists to advertisers, lead brokers, or unrelated third parties.
          </p>
        </section>

        <section id="your-rights" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            06. Retention &amp; Your Privacy Rights
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Order records are retained only as long as necessary to honor your 24-month warranty and meet statutory accounting rules. Regardless of your region (GDPR, UK GDPR, CCPA, or international jurisdictions), you may request access, correction, portability, or deletion of your personal data at any time.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#F8FAFD] p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0047B3] text-white">
                <Mail className="h-4 w-4" />
              </span>
              <div>
                <p className="font-display text-xs font-bold text-slate-950">
                  Privacy &amp; Data Requests
                </p>
                <p className="text-xs text-slate-600">
                  <a
                    href="mailto:support@fiftydollarshop.com?subject=Privacy%20%26%20Data%20Request"
                    className="font-semibold text-[#0047B3] underline decoration-[#0047B3]/40 underline-offset-2 hover:text-[#EA580C]"
                  >
                    support@fiftydollarshop.com
                  </a>{' '}
                  · Replies under 24 hours
                </p>
              </div>
            </div>
            <Link
              to="/contact"
              className="inline-flex min-h-[38px] items-center rounded-lg bg-[#0047B3] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#021B4D]"
            >
              Submit Request
            </Link>
          </div>
        </section>
      </article>
    </PolicyLayout>
  );
}
