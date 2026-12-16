import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Compass, Home, PackageCheck, ShoppingBag } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { PageTransition } from '../components/MotionPrimitives';

export function NotFoundPage() {
  const location = useLocation();

  return (
    <PageTransition>
      <SeoHead
        title="404 – Page Not Found | Fifty Dollar Shop"
        description="The page you are looking for could not be found on Fifty Dollar Shop. Explore our $50 flat-priced objects, shipping policy, or contact studio support."
        robots="noindex, follow"
      />

      <section className="mx-auto flex min-h-[65vh] max-w-4xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0047B3] shadow-2xs">
          <Compass className="h-4 w-4 text-[#EA580C]" />
          <span className="font-mono uppercase tracking-[0.16em]">Error 404</span>
        </div>

        <h1 className="mt-5 font-display text-4xl font-light tracking-tight text-slate-950 sm:text-6xl text-balance">
          Page Not Found
        </h1>

        <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
          We couldn&apos;t locate{' '}
          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-800">
            {location.pathname}
          </span>
          . It may have been moved, renamed, or removed from our studio catalog.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/shop"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0047B3] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#00358A]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Browse $50 Catalog</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            to="/"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
          >
            <Home className="h-4 w-4" />
            <span>Return Home</span>
          </Link>
        </div>

        <div className="mt-10 grid w-full max-w-2xl grid-cols-1 gap-3 border-t border-slate-200 pt-8 text-left sm:grid-cols-3">
          <Link
            to="/shipping-and-returns"
            className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-[#0047B3]"
          >
            <PackageCheck className="h-4 w-4 text-[#0047B3]" />
            <p className="mt-2 font-display text-sm font-semibold text-slate-950">
              Shipping &amp; Returns
            </p>
            <p className="mt-1 text-xs text-slate-500">
              $100+ free express shipping, $8 flat under $100, 30-day returns.
            </p>
          </Link>

          <Link
            to="/blogs"
            className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-[#0047B3]"
          >
            <Compass className="h-4 w-4 text-[#0047B3]" />
            <p className="mt-2 font-display text-sm font-semibold text-slate-950">
              Studio Journal
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Material dispatches, gift guides, and craft stories.
            </p>
          </Link>

          <Link
            to="/contact"
            className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-[#0047B3]"
          >
            <Home className="h-4 w-4 text-[#0047B3]" />
            <p className="mt-2 font-display text-sm font-semibold text-slate-950">
              Contact Support
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Help with sizing, bank transfers, or order tracking.
            </p>
          </Link>
        </div>
      </section>
    </PageTransition>
  );
}
