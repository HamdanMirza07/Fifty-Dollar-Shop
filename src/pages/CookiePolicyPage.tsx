import { useState } from 'react';
import { Check, Cookie, Lock, Sliders } from 'lucide-react';
import { PolicyLayout, type PolicySectionLink } from '../components/PolicyLayout';

const SECTIONS: PolicySectionLink[] = [
  { id: 'preferences', title: 'Manage Cookie Preferences' },
  { id: 'what-are-cookies', title: 'What Cookies & Local Storage Do' },
  { id: 'storage-ledger', title: 'Browser Storage Ledger' },
  { id: 'browser-controls', title: 'Browser-Level Controls' },
];

interface CookiePrefs {
  functional: boolean;
  analytics: boolean;
}

const STORAGE_ROWS = [
  {
    keyName: 'fds_cart',
    category: 'Essential',
    purpose: 'Preserves your shopping bag items, selected finishes, and $50 subtotal across reloads.',
    duration: 'Persistent (until cleared)',
  },
  {
    keyName: 'fds_saved_ids',
    category: 'Functional',
    purpose: 'Remembers objects saved to your personal Wishlist across Browse and Category views.',
    duration: 'Persistent (until cleared)',
  },
  {
    keyName: 'fifty_dollar_shop_currency_v1',
    category: 'Functional',
    purpose: 'Stores your selected display currency preference (USD, EUR, GBP, CAD, AUD, PKR) without tracking personal data.',
    duration: 'Persistent (until cleared)',
  },
  {
    keyName: 'fds_cookie_prefs',
    category: 'Essential',
    purpose: 'Stores your active privacy and cookie consent choices on this device.',
    duration: '12 Months',
  },
];

export function CookiePolicyPage() {
  const [prefs, setPrefs] = useState<CookiePrefs>(() => {
    try {
      const saved = window.localStorage.getItem('fds_cookie_prefs');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CookiePrefs>;
        return {
          functional: parsed.functional ?? true,
          analytics: parsed.analytics ?? false,
        };
      }
    } catch {
      // Ignore storage error
    }
    return { functional: true, analytics: false };
  });
  const [savedFeedback, setSavedFeedback] = useState(false);

  const handleSavePreferences = (nextPrefs: CookiePrefs) => {
    setPrefs(nextPrefs);
    try {
      window.localStorage.setItem('fds_cookie_prefs', JSON.stringify(nextPrefs));
    } catch {
      // Ignore storage error
    }
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2400);
  };

  return (
    <PolicyLayout
      title="Cookie Policy"
      eyebrow="Browser Storage & Consent · Fifty Dollar Shop"
      subtitle="We use minimal cookies and local browser storage strictly to keep your shopping bag, wishlist, and checkout preferences running cleanly—with zero third-party ad tracking."
      effectiveDate="December 1, 2026"
      canonicalPath="/cookie-policy"
      seoDescription="Manage your cookie preferences and review the browser storage ledger for Fifty Dollar Shop."
      sections={SECTIONS}
    >
      {/* Interactive Cookie Preferences Panel */}
      <section
        id="preferences"
        className="scroll-mt-28 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0047B3]">
              <Sliders className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-950">
                Manage Cookie Preferences
              </h2>
              <p className="text-xs text-slate-500">
                Customize optional browser storage directly on this device
              </p>
            </div>
          </div>

          {savedFeedback && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Check className="h-3.5 w-3.5" />
              <span>Preferences Saved</span>
            </span>
          )}
        </div>

        <div className="mt-6 space-y-3">
          {/* Essential — Always Active */}
          <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-[#F8FAFD] p-4">
            <div>
              <div className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-[#0047B3]" />
                <span className="font-display text-sm font-bold text-slate-950">
                  Strictly Essential Cookies
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Required for adding $50 objects to your bag, completing checkout, and preserving session security. Cannot be disabled.
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#0047B3]/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0047B3]">
              Always On
            </span>
          </div>

          {/* Functional */}
          <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
            <div>
              <span className="font-display text-sm font-bold text-slate-950">
                Functional &amp; Wishlist Storage
              </span>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Remembers your saved wishlist items, currency selection, and recently viewed object finishes.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.functional}
              aria-label="Toggle functional cookies"
              onClick={() => setPrefs((p) => ({ ...p, functional: !p.functional }))}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                prefs.functional ? 'bg-[#0047B3]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  prefs.functional ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Analytics */}
          <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
            <div>
              <span className="font-display text-sm font-bold text-slate-950">
                Aggregate Performance Analytics
              </span>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Helps our studio measure page load speed and stock demand without building advertising profiles.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.analytics}
              aria-label="Toggle analytics cookies"
              onClick={() => setPrefs((p) => ({ ...p, analytics: !p.analytics }))}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                prefs.analytics ? 'bg-[#0047B3]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  prefs.analytics ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => handleSavePreferences({ functional: false, analytics: false })}
            className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => handleSavePreferences(prefs)}
            className="min-h-[38px] rounded-lg border border-[#0047B3] bg-white px-4 py-2 text-xs font-bold text-[#0047B3] hover:bg-[#EEF4FF]"
          >
            Save Current Choices
          </button>
          <button
            type="button"
            onClick={() => handleSavePreferences({ functional: true, analytics: true })}
            className="min-h-[38px] rounded-lg bg-[#0047B3] px-5 py-2 text-xs font-bold text-white hover:bg-[#021B4D]"
          >
            Accept All
          </button>
        </div>
      </section>

      {/* Explanations & Browser Storage Ledger */}
      <article className="space-y-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-9">
        <section id="what-are-cookies" className="scroll-mt-28">
          <div className="flex items-center gap-2">
            <Cookie className="h-5 w-5 text-[#0047B3]" />
            <h2 className="font-display text-xl font-bold text-slate-950">
              What Cookies &amp; Local Storage Do
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Cookies and browser localStorage entries are small text files saved on your device when you browse our storefront. Fifty Dollar Shop relies primarily on lightweight client-side localStorage keys rather than cross-site third-party tracking pixels, ensuring faster page loads and keeping your browsing private.
          </p>
        </section>

        <section id="storage-ledger" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            Active Browser Storage Ledger
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Exact storage keys used by Fifty Dollar Shop on your browser:
          </p>

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-[#F8FAFD] text-slate-700">
                <tr>
                  <th className="border-b border-slate-200 px-4 py-3 font-mono font-bold uppercase tracking-wider">
                    Key
                  </th>
                  <th className="border-b border-slate-200 px-4 py-3 font-mono font-bold uppercase tracking-wider">
                    Type
                  </th>
                  <th className="border-b border-slate-200 px-4 py-3 font-mono font-bold uppercase tracking-wider">
                    Purpose
                  </th>
                  <th className="border-b border-slate-200 px-4 py-3 font-mono font-bold uppercase tracking-wider">
                    Duration
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {STORAGE_ROWS.map((row) => (
                  <tr key={row.keyName}>
                    <td className="px-4 py-3 font-mono font-semibold text-[#0047B3]">
                      {row.keyName}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{row.category}</td>
                    <td className="px-4 py-3 leading-relaxed">{row.purpose}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-500">
                      {row.duration}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="browser-controls" className="scroll-mt-28 border-t border-slate-100 pt-7">
          <h2 className="font-display text-xl font-bold text-slate-950">
            Browser-Level Controls
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            You can clear or block cookies and localStorage entries anytime through Chrome, Safari, Firefox, or Edge privacy settings. Note that blocking strictly essential storage will reset your shopping bag when you refresh or leave the site.
          </p>
        </section>
      </article>
    </PolicyLayout>
  );
}
