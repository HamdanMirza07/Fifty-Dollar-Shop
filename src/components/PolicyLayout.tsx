import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  Cookie,
  FileText,
  Mail,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { PageTransition } from './MotionPrimitives';
import { SeoHead } from './SeoHead';

export interface PolicySectionLink {
  id: string;
  title: string;
}

interface PolicyLayoutProps {
  title: string;
  seoTitle?: string;
  eyebrow: string;
  subtitle: string;
  effectiveDate: string;
  canonicalPath: string;
  seoDescription: string;
  sections: PolicySectionLink[];
  children: ReactNode;
}

const POLICY_DIRECTORY = [
  {
    to: '/privacy-policy',
    label: 'Privacy Policy',
    icon: ShieldCheck,
  },
  {
    to: '/terms-and-conditions',
    label: 'Terms & Conditions',
    icon: FileText,
  },
  {
    to: '/cookie-policy',
    label: 'Cookie Policy',
    icon: Cookie,
  },
  {
    to: '/shipping-and-returns',
    label: 'Shipping & Returns',
    icon: Truck,
  },
];

export function PolicyLayout({
  title,
  seoTitle,
  eyebrow,
  subtitle,
  effectiveDate,
  canonicalPath,
  seoDescription,
  sections,
  children,
}: PolicyLayoutProps) {
  const location = useLocation();

  return (
    <PageTransition>
      <SeoHead
        title={seoTitle ?? `${title} – Fifty Dollar Shop`}
        description={seoDescription}
        canonicalPath={canonicalPath}
      />

      {/* Editorial Royal Blue Policy Hero */}
      <section className="relative overflow-hidden border-b border-[#021B4D]/20 bg-gradient-to-br from-[#021847] via-[#04368A] to-[#0047B3] pt-24 pb-12 text-white lg:pt-28 lg:pb-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,194,14,0.12)_0%,transparent_58%)]"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-blue-100/80"
          >
            <Link to="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-blue-200/50" />
            <span className="font-semibold text-[#FFC20E]">{title}</span>
          </nav>

          <div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFC20E]">
                {eyebrow}
              </span>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                {title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-blue-100/85 sm:text-base">
                {subtitle}
              </p>
            </div>

            <div className="shrink-0 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-xs">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-blue-200/80">
                Last Updated
              </span>
              <span className="mt-0.5 block font-mono text-sm font-bold text-[#FFC20E] tabular-nums">
                {effectiveDate}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Grid with Sticky Left Navigation */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Sticky Sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4 xl:col-span-3">
            {/* Section Jump Links */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
              <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900">
                On This Page
              </h2>
              <ul className="mt-3 space-y-1">
                {sections.map((sec, idx) => (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      className="flex items-start gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-[#EEF4FF] hover:text-[#0047B3]"
                    >
                      <span className="font-mono text-[11px] font-bold text-[#0047B3] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{sec.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Policy & Help Directory */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
              <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900">
                Legal &amp; Studio Policies
              </h2>
              <ul className="mt-3 space-y-1">
                {POLICY_DIRECTORY.map((doc) => {
                  const Icon = doc.icon;
                  const active = location.pathname === doc.to;
                  return (
                    <li key={doc.to}>
                      <Link
                        to={doc.to}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#0047B3] text-white'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-[#0047B3]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{doc.label}</span>
                        </span>
                        <ArrowRight className="h-3 w-3 opacity-75" />
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Have a question about an order, refund, or privacy request?
                </p>
                <Link
                  to="/contact"
                  className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0047B3] hover:text-[#021B4D]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Contact Studio Care</span>
                </Link>
              </div>
            </div>
          </aside>

          {/* Right Main Policy Content */}
          <div className="space-y-6 lg:col-span-8 xl:col-span-9">{children}</div>
        </div>
      </div>
    </PageTransition>
  );
}
