import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Heart, Star, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { ProductImage } from './ProductImage';
import { STUDIO_EASE } from './MotionPrimitives';

export function QuickViewModal() {
  const {
    quickViewProduct,
    closeQuickView,
    addToCart,
    toggleSaved,
    isSaved,
    formatPrice,
  } = useCart();

  const [selectedVariantId, setSelectedVariantId] = useState('');

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedVariantId(quickViewProduct.variants[0]?.id ?? 'standard');
    }
  }, [quickViewProduct]);

  useEffect(() => {
    if (!quickViewProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuickView();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickViewProduct, closeQuickView]);

  const saved = quickViewProduct ? isSaved(quickViewProduct.id) : false;
  const activeVariant =
    quickViewProduct?.variants.find((v) => v.id === selectedVariantId) ??
    quickViewProduct?.variants[0] ??
    (quickViewProduct
      ? {
          id: 'standard',
          name: 'Studio Standard',
          swatchHex: '#0047B3',
          editionNote: quickViewProduct.category,
        }
      : undefined);

  const hasDiscount =
    quickViewProduct && quickViewProduct.compareAtPrice > quickViewProduct.price;

  return (
    <AnimatePresence>
      {quickViewProduct && activeVariant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view ${quickViewProduct.name}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeQuickView}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.26, ease: STUDIO_EASE }}
            className="relative z-10 grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl md:grid-cols-12"
          >
            <button
              type="button"
              onClick={closeQuickView}
              aria-label="Close quick view"
              className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-lg bg-white/90 text-slate-600 shadow-xs backdrop-blur-xs transition-colors hover:bg-slate-100 hover:text-slate-950"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="bg-slate-100 md:col-span-6">
              <div className="aspect-[4/3] h-full w-full md:aspect-auto">
                <ProductImage
                  src={quickViewProduct.image}
                  alt={quickViewProduct.imageAlt}
                  title={quickViewProduct.name}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between p-6 md:col-span-6">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="uppercase tracking-wider text-[#0052CC] font-semibold">
                    {quickViewProduct.categories?.join(' · ') || quickViewProduct.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{quickViewProduct.sku}</span>
                </div>

                <h2 className="mt-2 font-display text-xl font-bold text-slate-950">
                  {quickViewProduct.name}
                </h2>

                <div className="mt-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-2xl font-bold text-slate-950 tabular-nums">
                      {formatPrice(quickViewProduct.price)}
                    </span>
                    {hasDiscount && (
                      <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                        {formatPrice(quickViewProduct.compareAtPrice)}
                      </span>
                    )}
                  </div>
                  {quickViewProduct.reviewCount > 0 && (
                    <div className="flex items-center gap-1 text-xs text-slate-600">
                      <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
                      <span className="font-mono font-semibold text-slate-950 tabular-nums">
                        {quickViewProduct.rating.toFixed(1)}
                      </span>
                      <span className="tabular-nums">({quickViewProduct.reviewCount})</span>
                    </div>
                  )}
                </div>

                <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-slate-600">
                  {quickViewProduct.description}
                </p>

                {quickViewProduct.variants.length > 1 && (
                  <div className="mt-5">
                    <p className="text-xs font-semibold text-slate-900">
                      Option: <span className="font-normal text-slate-600">{activeVariant.name}</span>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {quickViewProduct.variants.map((variant) => {
                        const active = variant.id === activeVariant.id;
                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() => setSelectedVariantId(variant.id)}
                            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#0047B3] bg-blue-50/60 text-slate-950'
                                : 'border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-slate-300"
                              style={{ backgroundColor: variant.swatchHex }}
                            />
                            <span>{variant.name.split('/')[0].trim()}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {quickViewProduct.highlights.length > 0 && (
                  <ul className="mt-5 space-y-1.5">
                    {quickViewProduct.highlights.slice(0, 3).map((hl) => (
                      <li key={hl} className="flex items-start gap-2 text-xs text-slate-600">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0047B3]" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(quickViewProduct, activeVariant.id, 1, true);
                      closeQuickView();
                    }}
                    className="min-h-[44px] flex-1 rounded-lg bg-[#0047B3] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#00358A]"
                  >
                    Add to Bag — {formatPrice(quickViewProduct.price)}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSaved(quickViewProduct)}
                    aria-label={saved ? 'Remove from saved' : 'Save object'}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      saved
                        ? 'border-red-200 bg-red-50 text-red-600'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <Link
                  to={`/product/${quickViewProduct.slug}`}
                  onClick={closeQuickView}
                  className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                >
                  <span>Open Full Product Page &amp; Specs</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
