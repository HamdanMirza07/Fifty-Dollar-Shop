import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, Heart, ShoppingCart, Star } from 'lucide-react';
import type { Product } from '../data/products';
import { useCart } from '../context/CartContext';
import { ProductImage } from './ProductImage';
import { STUDIO_EASE } from './MotionPrimitives';

export interface ShopCatalogCardProps {
  product: Product;
  index: number;
  isList: boolean;
  saved: boolean;
  onToggleSave: () => void;
  onQuickView: () => void;
  onAdd: () => void;
}

export function ShopCatalogCard({
  product,
  index,
  isList,
  saved,
  onToggleSave,
  onQuickView,
  onAdd,
}: ShopCatalogCardProps) {
  const { formatPrice } = useCart();
  const hasDiscount = product.compareAtPrice > product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;
  const categoryLabel =
    product.categories && product.categories.length > 0
      ? product.categories.join(' · ')
      : product.category;

  if (isList) {
    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: index * 0.04, ease: STUDIO_EASE }}
        className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white sm:flex-row"
      >
        <Link
          to={`/product/${product.slug}`}
          className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#F5F6F8] sm:w-64"
        >
          <ProductImage
            src={product.image}
            alt={product.imageAlt}
            title={product.name}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
          />
          {hasDiscount && (
            <span className="absolute left-2.5 top-2.5 bg-[#0047B3] px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
              -{discountPct}%
            </span>
          )}
        </Link>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="truncate">{categoryLabel}</span>
              {product.reviewCount > 0 && (
                <span className="inline-flex shrink-0 items-center gap-1 font-mono font-semibold text-slate-700 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
                  {product.rating.toFixed(1)} ({product.reviewCount})
                </span>
              )}
            </div>
            <h3 className="mt-1.5 font-display text-lg font-bold text-slate-950">
              <Link to={`/product/${product.slug}`} className="hover:text-[#0052CC]">
                {product.name}
              </Link>
            </h3>
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-lg font-bold text-slate-950 tabular-nums">
                {formatPrice(product.price)}
              </span>
              {hasDiscount && (
                <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                  {formatPrice(product.compareAtPrice)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleSave}
                aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                  saved
                    ? 'border-red-200 bg-red-50 text-red-600'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onQuickView}
                className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Quick View
              </button>
              <button
                type="button"
                onClick={onAdd}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0047B3] px-4 text-xs font-semibold text-white hover:bg-[#0052CC]"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                <span>Add to Bag</span>
              </button>
            </div>
          </div>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.34,
        delay: Math.min(index * 0.04, 0.25),
        ease: STUDIO_EASE,
      }}
      whileHover={{ y: -3 }}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-shadow duration-200 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F6F8]">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          <ProductImage
            src={product.image}
            alt={product.imageAlt}
            title={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {hasDiscount && (
          <span className="pointer-events-none absolute left-2.5 top-2.5 bg-[#0047B3] px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
            -{discountPct}%
          </span>
        )}
        <span className="pointer-events-none absolute right-2.5 top-2.5 rounded bg-emerald-700/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
          {product.statusLabel}
        </span>

        {/* Hover Quick Controls */}
        <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            onClick={onQuickView}
            aria-label={`Quick view ${product.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/95 text-slate-700 shadow-sm hover:text-[#0047B3]"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleSave}
            aria-label={saved ? 'Remove from saved' : 'Save object'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg bg-white/95 shadow-sm ${
              saved ? 'text-red-600' : 'text-slate-700 hover:text-red-600'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-[#0052CC]">
            {categoryLabel}
          </p>
          <h3 className="mt-1 line-clamp-2 font-display text-sm font-bold leading-snug text-slate-950">
            <Link
              to={`/product/${product.slug}`}
              className="transition-colors hover:text-[#0052CC]"
            >
              {product.name}
            </Link>
          </h3>

          {product.optionGroups && product.optionGroups.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {product.optionGroups.slice(0, 2).map((g) => (
                <span
                  key={g.name}
                  className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                >
                  {g.options.length > 1
                    ? `${g.options.length} ${g.name}${!/s$/i.test(g.name) ? 's' : ''}`
                    : `${g.name}: ${g.options[0]}`}
                </span>
              ))}
            </div>
          )}

          {product.reviewCount > 0 && (
            <div className="mt-2 flex items-center gap-1 text-[#D97706]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-current" />
              ))}
              <span className="ml-1 font-mono text-[11px] text-slate-500 tabular-nums">
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-sm font-bold text-slate-950 tabular-nums">
              {formatPrice(product.price)}
            </span>
            {hasDiscount && (
              <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={onAdd}
            aria-label={`Add ${product.name} to bag`}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0047B3] transition-colors hover:border-[#0047B3] hover:bg-[#0047B3] hover:text-white"
          >
            <ShoppingCart className="h-4 w-4" />
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
