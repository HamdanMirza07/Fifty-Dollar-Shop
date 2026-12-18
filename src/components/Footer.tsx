import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Globe,
  Headphones,
  Mail,
  RotateCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { CURRENCIES, useCart, type CurrencyCode } from '../context/CartContext';
import { useStore, type SocialPlatformId } from '../context/StoreContext';
import { sanitizeSafeClientUrl } from '../utils/wooMapper';

export function Footer() {
  const { currency, setCurrency, formatPrice } = useCart();
  const { categories, storeSettings, getCategoryPath } = useStore();

  const footerHighlights = [
    {
      index: '01',
      label: `${formatPrice(50)} Flat Standard`,
      detail: 'Every item, every category',
    },
    {
      index: '02',
      label: 'Curated Seasonal & Home',
      detail: 'Direct value with zero markups',
    },
    {
      index: '03',
      label: 'Instant Order Slips',
      detail: 'Encrypted Stripe Card Checkout',
    },
  ];

  const activeFooterSocials = (
    [
      { id: 'instagram' as SocialPlatformId, label: 'Instagram' },
      { id: 'facebook' as SocialPlatformId, label: 'Facebook' },
      { id: 'tiktok' as SocialPlatformId, label: 'TikTok' },
      { id: 'youtube' as SocialPlatformId, label: 'YouTube' },
    ]
  )
    .map((item) => {
      const safeHref = sanitizeSafeClientUrl(storeSettings.socialLinks?.[item.id]?.url ?? '');
      if (!safeHref || !/^https?:\/\//i.test(safeHref)) return null;
      return { ...item, href: safeHref };
    })
    .filter((item): item is { id: SocialPlatformId; label: string; href: string } => item !== null);

  return (
    <footer className="w-full bg-white text-[#0047B3]">
      {/* Top Studio Editorial Showcase Band (Royal Blue) */}
      <div className="border-y border-[#021B4D]/20 bg-gradient-to-r from-[#021B4D] via-[#032B78] to-[#021B4D]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#FFC20E] uppercase">
                {storeSettings.storeName} · Direct Release
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl text-balance">
                Every curated object, one honest {formatPrice(50)} price.
              </h2>
              <p className="mt-2 text-sm font-medium leading-relaxed text-blue-100/85">
                Orders ship with 0–1 business days handling and 5–7 business days transit (5–8 business days delivery) with free shipping on all USA orders.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/shop"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#FFC20E] px-5 py-2.5 text-sm font-extrabold text-[#021B4D] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FFD24C] whitespace-nowrap shrink-0"
              >
                <span>Browse All {formatPrice(50, { compact: true })} Objects</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/shipping-and-returns"
                className="inline-flex min-h-[44px] items-center rounded-xl border border-white/25 bg-white/5 px-5 py-2.5 text-sm font-bold text-white transition-colors duration-200 hover:bg-white/15 whitespace-nowrap shrink-0"
              >
                Shipping &amp; Returns
              </Link>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-3 sm:gap-6">
            {footerHighlights.map((item) => (
              <div key={item.index} className="flex items-baseline gap-2.5">
                <span className="font-mono text-xs font-bold text-[#FFC20E] tabular-nums">
                  {item.index}.
                </span>
                <div className="min-w-0">
                  <span className="font-display text-sm font-bold text-white">
                    {item.label}
                  </span>
                  <span className="ml-2 text-xs font-medium text-blue-100/75">
                    — {item.detail}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Studio Footer */}
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-3 lg:grid-cols-12">
          {/* Col 1: Brand Identity & Studio Support */}
          <div className="sm:col-span-3 lg:col-span-5">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-0.5 shadow-sm">
                <img
                  src="/assets/aistudio/image_631217a8.webp"
                  alt={storeSettings.storeName}
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain mix-blend-multiply"
                />
              </span>
              <div>
                <span className="block font-display text-2xl font-extrabold tracking-tight text-[#021B4D]">
                  {storeSettings.storeName}
                </span>
                <span className="block font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#EA580C]">
                  Every Object {formatPrice(50)} Flat
                </span>
              </div>
            </Link>

            <p className="mt-4 max-w-sm text-sm font-semibold leading-relaxed text-[#0047B3]/90">
              Curated gifts, cozy home upgrades, heated winter wear, smart wellness gadgets, and festive seasonal decor—every item priced strictly at {formatPrice(50)} flat.
            </p>

            <div className="mt-5 space-y-2.5 text-sm font-bold text-[#0047B3]">
              <a
                href={`mailto:${storeSettings.supportEmail}?subject=Fifty%20Dollar%20Shop%20Inquiry`}
                className="flex items-center gap-2 transition-colors hover:text-[#EA580C]"
              >
                <Mail className="h-4 w-4 text-[#EA580C]" />
                <span className="underline decoration-[#EA580C]/40 underline-offset-4">
                  {storeSettings.supportEmail}
                </span>
              </a>
              <Link
                to="/contact"
                className="flex items-center gap-2 transition-colors hover:text-[#EA580C]"
              >
                <Headphones className="h-4 w-4 text-[#EA580C]" />
                <span>Monday – Saturday, 09:00 – 19:00 EST</span>
              </Link>
            </div>

            {activeFooterSocials.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {activeFooterSocials.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFD] px-3 py-1.5 text-xs font-bold text-[#0047B3] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#0047B3] hover:bg-[#0047B3] hover:text-white hover:shadow-md"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-md bg-white text-[#0047B3] shadow-2xs transition-all duration-300 ease-out group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-white/15 group-hover:text-[#FFC20E]">
                      {social.id === 'instagram' && (
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current transition-transform duration-300 group-hover:scale-110" strokeWidth="2" aria-hidden="true">
                          <rect x="3" y="3" width="18" height="18" rx="5" />
                          <circle cx="12" cy="12" r="4" />
                          <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
                        </svg>
                      )}
                      {social.id === 'facebook' && (
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current transition-transform duration-300 group-hover:scale-110" aria-hidden="true">
                          <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5H16.5V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.5v3h2.6V21h3.4z" />
                        </svg>
                      )}
                      {social.id === 'tiktok' && (
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current transition-transform duration-300 group-hover:scale-110" aria-hidden="true">
                          <path d="M19.6 7.8a4.7 4.7 0 0 1-3.4-1.5 4.8 4.8 0 0 1-1.3-3.3h-3v12.2a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.6a5.6 5.6 0 1 0 4.8 5.6V8.9a7.7 7.7 0 0 0 4.7 1.6V7.8z" />
                        </svg>
                      )}
                      {social.id === 'youtube' && (
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current transition-transform duration-300 group-hover:scale-110" aria-hidden="true">
                          <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.2V8.8l5.2 3.2-5.2 3.2z" />
                        </svg>
                      )}
                    </span>
                    <span>{social.label}</span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Col 2: Navigation Menu */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-base font-extrabold tracking-tight text-[#021B4D] sm:text-lg">
              Menu
            </h3>
            <span className="mt-1.5 block h-0.5 w-8 rounded-full bg-[#EA580C]" />
            <ul className="mt-4 space-y-2.5 text-sm font-semibold">
              <li>
                <Link to="/" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/shop" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  Shop
                </Link>
              </li>
              <li>
                <Link to="/blogs" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  Blogs
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Shop Categories */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-base font-extrabold tracking-tight text-[#021B4D] sm:text-lg">
              Shop Categories
            </h3>
            <span className="mt-1.5 block h-0.5 w-8 rounded-full bg-[#EA580C]" />
            <ul className="mt-4 space-y-2.5 text-sm font-semibold">
              <li>
                <Link to="/shop" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  All {formatPrice(50, { compact: true })} Objects
                </Link>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={getCategoryPath(cat.id)}
                    className="text-[#0047B3] transition-colors hover:text-[#EA580C]"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Company */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-base font-extrabold tracking-tight text-[#021B4D] sm:text-lg">
              Company
            </h3>
            <span className="mt-1.5 block h-0.5 w-8 rounded-full bg-[#EA580C]" />
            <ul className="mt-4 space-y-2.5 text-sm font-semibold">
              <li>
                <Link to="/about" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  The {formatPrice(50, { compact: true })} Standard
                </Link>
              </li>
              <li>
                <Link to="/shipping-and-returns" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  Shipping &amp; Returns
                </Link>
              </li>
              <li>
                <Link to="/faq" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link to="/blogs" className="text-[#0047B3] transition-colors hover:text-[#EA580C]">
                  Store Journal
                </Link>
              </li>
            </ul>
          </div>
        </div>
        {/* Trust Badges Strip */}
        <div className="mt-10 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-7 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFD] px-4 py-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#0047B3]" />
            <div>
              <p className="font-display text-xs font-bold text-[#021B4D]">Secure Checkout</p>
              <p className="text-[11px] text-slate-600">Encrypted Stripe &amp; Apple Pay payments</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFD] px-4 py-3">
            <RotateCcw className="h-5 w-5 shrink-0 text-[#0047B3]" />
            <div>
              <p className="font-display text-xs font-bold text-[#021B4D]">30-Day Returns</p>
              <p className="text-[11px] text-slate-600">Hassle-free returns within 30 days</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFD] px-4 py-3">
            <Truck className="h-5 w-5 shrink-0 text-[#0047B3]" />
            <div>
              <p className="font-display text-xs font-bold text-[#021B4D]">Free Shipping USA</p>
              <p className="text-[11px] text-slate-600">5–8 business days delivery on every order</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright, Legal Links & Currency Selector (Royal Blue) */}
      <div className="border-t border-white/15 bg-gradient-to-r from-[#02215E] via-[#032B78] to-[#02215E] text-blue-100">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-5 text-xs font-semibold sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p className="text-blue-100/95">
            &copy; {new Date().getFullYear()}{' '}
            <span className="font-extrabold text-white">{storeSettings.storeName}</span>. Crafted for
            everyday longevity at{' '}
            <span className="font-extrabold text-[#FFC20E]">{formatPrice(50)} flat</span>.
          </p>

          <div className="flex flex-wrap items-center gap-5 font-bold sm:gap-6">
            <Link to="/privacy-policy" className="text-blue-100 transition-colors hover:text-[#FFC20E]">
              Privacy Policy
            </Link>
            <Link
              to="/terms-and-conditions"
              className="text-blue-100 transition-colors hover:text-[#FFC20E]"
            >
              Terms &amp; Conditions
            </Link>
            <Link to="/cookie-policy" className="text-blue-100 transition-colors hover:text-[#FFC20E]">
              Cookie Policy
            </Link>
            <Link
              to="/shipping-and-returns"
              className="text-blue-100 transition-colors hover:text-[#FFC20E]"
            >
              Shipping &amp; Returns
            </Link>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-white">
            <Globe className="h-3.5 w-3.5 text-[#FFC20E]" />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              aria-label="Select store currency"
              className="bg-transparent text-xs font-bold text-white focus:outline-none"
            >
              {CURRENCIES.map((cur) => (
                <option key={cur.code} value={cur.code} className="bg-[#021B4D] text-white">
                  {cur.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </footer>
  );
}
