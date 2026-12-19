import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, Eye, Heart, Plus, Star } from 'lucide-react';
import type { Product } from '../data/products';
import { useCart } from '../context/CartContext';
import { ProductImage } from './ProductImage';
import { STUDIO_EASE } from './MotionPrimitives';

interface ProductCardProps {
  product: Product;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const { addToCart, openQuickView, toggleSaved, isSaved, formatPrice } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? 'standard'
  );
  const [justAdded, setJustAdded] = useState(false);

  const saved = isSaved(product.id);
  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0] ?? {
      id: 'standard',
      name: 'Studio Standard',
      swatchHex: '#0047B3',
      editionNote: product.category,
    };

  const hasDiscount = product.compareAtPrice > product.price;
  const categoryLabel =
    product.categories && product.categories.length > 0
      ? product.categories.join(' · ')
      : product.category;

  const handleQuickAdd = () => {
    addToCart(product, activeVariant.id, 1, false);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1300);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.42,
        delay: Math.min(index * 0.06, 0.3),
        ease: STUDIO_EASE,
      }}
      whileHover={{ y: -4 }}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-shadow duration-200 hover:shadow-lg"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          <ProductImage
            src={product.image}
            alt={product.imageAlt}
            title={product.name}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
          />
        </Link>

        {/* Subtle Hover Action Overlay Controls */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => openQuickView(product)}
            aria-label={`Quick view ${product.name}`}
            className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/92 px-2.5 text-xs font-semibold text-slate-800 opacity-0 shadow-sm backdrop-blur-xs transition-all duration-200 hover:bg-white hover:text-[#0052CC] group-hover:opacity-100 focus-visible:opacity-100"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Quick View</span>
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={() => toggleSaved(product)}
            aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
            className={`pointer-events-auto flex h-9 w-9 items-center justify-center rounded-lg bg-white/92 shadow-sm backdrop-blur-xs transition-all duration-200 ${
              saved
                ? 'text-red-600 opacity-100'
                : 'text-slate-600 opacity-0 hover:text-slate-950 group-hover:opacity-100 focus-visible:opacity-100'
            }`}
          >
            <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
          </motion.button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 sm:text-xs">
            <span className="truncate font-semibold uppercase tracking-wider text-[#0052CC]">
              {categoryLabel}
            </span>
            {product.reviewCount > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1 font-mono tabular-nums text-slate-600">
                <Star className="h-3 w-3 fill-[#D97706] text-[#D97706]" />
                {product.rating.toFixed(1)}
              </span>
            )}
          </div>

          <h3 className="mt-1 line-clamp-2 font-display text-xs font-semibold leading-snug text-slate-950 sm:mt-1.5 sm:line-clamp-none sm:text-base">
            <Link
              to={`/product/${product.slug}`}
              className="transition-colors hover:text-[#0052CC]"
            >
              {product.name}
            </Link>
          </h3>

          <p className="mt-1.5 hidden line-clamp-2 text-sm leading-relaxed text-slate-600 sm:block">
            {product.tagline}
          </p>

          {product.optionGroups && product.optionGroups.length > 0 ? (
            <div className="mt-2 hidden space-y-1.5 sm:mt-3 sm:block">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-600">
                {product.optionGroups.map((g) => (
                  <span
                    key={g.name}
                    className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700"
                  >
                    {g.options.length > 1
                      ? `${g.options.length} ${g.name}${g.options.length > 1 && !/s$/i.test(g.name) ? 's' : ''}`
                      : `${g.name}: ${g.options[0]}`}
                  </span>
                ))}
              </div>
              {product.variants.length > 1 && (
                <p className="truncate text-[11px] text-slate-500">
                  Selected: <span className="font-semibold text-slate-800">{activeVariant.name}</span>
                </p>
              )}
            </div>
          ) : (
            product.variants.length > 1 && (
              <div className="mt-2.5 flex items-center gap-1.5 sm:mt-3.5 sm:gap-2">
                {product.variants.slice(0, 5).map((variant) => {
                  const active = variant.id === activeVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      title={variant.name}
                      aria-label={`Select ${variant.name} finish`}
                      className={`h-3.5 w-3.5 rounded-full border transition-transform sm:h-4 sm:w-4 ${
                        active
                          ? 'scale-110 border-[#0052CC] ring-2 ring-[#0052CC]/25'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: variant.swatchHex }}
                    />
                  );
                })}
                <span className="hidden truncate text-[11px] text-slate-500 sm:inline">
                  {activeVariant.name.split('/')[0].trim()}
                </span>
              </div>
            )
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 sm:mt-5 sm:gap-3 sm:pt-4">
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <span className="font-mono text-xs font-semibold text-slate-950 tabular-nums sm:text-[15px]">
              {formatPrice(product.price)}
            </span>
            {hasDiscount && (
              <span className="font-mono text-[10px] text-slate-400 line-through tabular-nums sm:text-xs">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/product/${product.slug}`}
              className="hidden min-h-[38px] items-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 whitespace-nowrap shrink-0 sm:inline-flex"
            >
              Details
            </Link>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={handleQuickAdd}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#0052CC] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#00358A] whitespace-nowrap shrink-0 sm:min-h-[38px] sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs"
            >
              {justAdded ? (
                <>
                  <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span>Add</span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
