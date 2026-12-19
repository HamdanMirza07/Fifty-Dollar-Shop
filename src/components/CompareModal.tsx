import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeftRight, Star, X } from 'lucide-react';
import { ProductImage } from './ProductImage';
import { STUDIO_EASE } from './MotionPrimitives';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CompareModal({ isOpen, onClose }: CompareModalProps) {
  const { addToCart, formatPrice } = useCart();
  const { products } = useStore();
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    products.slice(0, 3).map((p) => p.slug)
  );

  useEffect(() => {
    setSelectedSlugs((prev) => {
      if (products.length === 0) return [];
      const valid = prev.filter((slug) => products.some((p) => p.slug === slug));
      const desiredCount = Math.min(3, products.length);
      if (valid.length === desiredCount) return prev;
      const next = [...valid];
      for (const p of products) {
        if (next.length >= desiredCount) break;
        if (!next.includes(p.slug)) next.push(p.slug);
      }
      return next;
    });
  }, [products]);

  const comparedItems = selectedSlugs
    .map((slug) => products.find((p) => p.slug === slug))
    .filter((p): p is (typeof products)[number] => Boolean(p));

  const updateSlot = (slotIdx: number, newSlug: string) => {
    setSelectedSlugs((prev) => {
      const next = [...prev];
      next[slotIdx] = newSlug;
      return next;
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Compare $50 studio objects"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25, ease: STUDIO_EASE }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ArrowLeftRight className="h-5 w-5 text-[#0052CC]" />
                <h2 className="font-display text-lg font-bold text-slate-950">
                  Side-by-Side Product Comparison
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close comparison"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-auto p-6">
              {comparedItems.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-600">
                  No live store products are loaded to compare right now.
                </div>
              ) : (
                <div className="grid min-w-[680px] grid-cols-3 gap-5">
                  {comparedItems.map((product, idx) => {
                    const hasDiscount = product.compareAtPrice > product.price;
                    const firstSpec = product.specs[0];
                    return (
                      <div
                        key={`${product.id}-${idx}`}
                        className="flex flex-col rounded-xl border border-slate-200 bg-[#FAFAFB] p-4"
                      >
                        <select
                          aria-label={`Select product for comparison column ${idx + 1}`}
                          value={product.slug}
                          onChange={(e) => updateSlot(idx, e.target.value)}
                          className="mb-3 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-[#0052CC] focus:outline-none"
                        >
                          {products.map((opt) => (
                            <option key={opt.slug} value={opt.slug}>
                              {opt.name}
                            </option>
                          ))}
                        </select>

                        <Link
                          to={`/product/${product.slug}`}
                          onClick={onClose}
                          className="aspect-square w-full overflow-hidden rounded-lg border border-slate-200 bg-white"
                        >
                          <ProductImage
                            src={product.image}
                            alt={product.imageAlt}
                            title={product.name}
                            className="h-full w-full object-cover"
                          />
                        </Link>

                        <div className="mt-4 space-y-2.5 text-xs">
                          <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                            <span className="text-slate-500">Flat Price</span>
                            <span className="font-mono text-sm font-bold text-[#0052CC] tabular-nums">
                              {formatPrice(product.price)}
                            </span>
                          </div>
                          {hasDiscount && (
                            <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                              <span className="text-slate-500">Regular Price</span>
                              <span className="font-mono text-slate-500 line-through tabular-nums">
                                {formatPrice(product.compareAtPrice)}
                              </span>
                            </div>
                          )}
                          {product.reviewCount > 0 && (
                            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                              <span className="text-slate-500">Rating</span>
                              <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-900 tabular-nums">
                                <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
                                {product.rating.toFixed(1)} ({product.reviewCount})
                              </span>
                            </div>
                          )}
                          <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                            <span className="text-slate-500">Category</span>
                            <span className="truncate pl-2 text-right font-medium text-slate-900">
                              {product.categories?.join(', ') || product.category}
                            </span>
                          </div>
                          {firstSpec && (
                            <div className="pt-1">
                              <p className="text-slate-500">{firstSpec.label}</p>
                              <p className="mt-0.5 font-mono font-medium text-slate-900">
                                {firstSpec.value}
                              </p>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            addToCart(
                              product,
                              product.variants[0]?.id ?? 'standard',
                              1,
                              true
                            );
                            onClose();
                          }}
                          className="mt-5 min-h-[40px] w-full rounded-lg bg-[#0047B3] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00358A]"
                        >
                          Add to Bag — {formatPrice(product.price)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
