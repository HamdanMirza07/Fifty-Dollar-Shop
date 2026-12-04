import { Check, Search, SlidersHorizontal } from 'lucide-react';
import {
  COLOR_FILTERS,
  type ProductCategory,
  type ProductColorFamily,
} from '../data/products';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';

export interface CatalogFilterSidebarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  minRetailValue: number;
  onMinRetailValueChange: (val: number) => void;
  selectedColor: ProductColorFamily | null;
  onSelectColor: (color: ProductColorFamily | null) => void;
  selectedFormat: string | null;
  onSelectFormat: (fmt: string | null) => void;
  selectedCategory: 'All' | ProductCategory;
  onSelectCategory: (cat: 'All' | ProductCategory) => void;
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  onReset: () => void;
}

export function CatalogFilterSidebar({
  searchQuery,
  onSearchChange,
  minRetailValue,
  onMinRetailValueChange,
  selectedColor,
  onSelectColor,
  selectedFormat,
  onSelectFormat,
  selectedCategory,
  onSelectCategory,
  selectedTag,
  onSelectTag,
  onReset,
}: CatalogFilterSidebarProps) {
  const { formatPrice } = useCart();
  const { products, categories, allTags, allFormats, getCategoryCount } = useStore();

  return (
    <div className="space-y-7">
      {/* Search Product */}
      <div>
        <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-950">
          <SlidersHorizontal className="h-4 w-4 text-[#0047B3]" />
          <span>Filters</span>
        </div>
        <div className="relative mt-4">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search Product"
            aria-label="Search product in catalog"
            className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white pl-3.5 pr-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
          />
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      {/* Price / Retail Equivalent Range Slider */}
      <div className="border-t border-slate-200 pt-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900">
            Retail Value
          </h2>
          <span className="font-mono text-[11px] font-semibold text-[#0052CC] tabular-nums">
            All {formatPrice(50, { compact: true })} Flat
          </span>
        </div>
        <input
          type="range"
          min={80}
          max={220}
          step={5}
          value={minRetailValue}
          onChange={(e) => onMinRetailValueChange(Number(e.target.value))}
          aria-label="Minimum comparable retail value"
          className="mt-3 w-full accent-[#0047B3]"
        />
        <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-500 tabular-nums">
          <span>Min Value: {formatPrice(minRetailValue, { compact: true })}</span>
          <span>Max Value: {formatPrice(220, { compact: true })}</span>
        </div>
      </div>

      {/* Color Swatch Filter */}
      <div className="border-t border-slate-200 pt-5">
        <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900">
          Color
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          {COLOR_FILTERS.map((c) => {
            const active = selectedColor === c.name;
            return (
              <button
                key={c.name}
                type="button"
                title={c.name}
                aria-label={`Filter by ${c.name} color`}
                onClick={() => onSelectColor(active ? null : c.name)}
                className={`flex h-6 w-6 items-center justify-center rounded-full border transition-transform ${
                  active
                    ? 'scale-110 border-[#0047B3] ring-2 ring-[#0047B3]/30'
                    : 'border-slate-300 hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
              >
                {active && (
                  <Check
                    className={`h-3 w-3 ${
                      c.name === 'Alabaster' ? 'text-slate-950' : 'text-white'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Format / Spec Size Filter */}
      {allFormats.length > 0 && (
        <div className="border-t border-slate-200 pt-5">
          <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900">
            Edition Spec
          </h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {allFormats.map((fmt) => {
              const active = selectedFormat === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => onSelectFormat(active ? null : fmt)}
                  className={`min-h-[30px] rounded border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[#0047B3] bg-[#0047B3] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {fmt}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Synchronized Category List with Live Counts */}
      <div className="border-t border-slate-200 pt-5">
        <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900">
          Category
        </h2>
        <ul className="mt-3 space-y-1.5">
          <li>
            <button
              type="button"
              onClick={() => onSelectCategory('All')}
              className={`flex w-full items-center justify-between py-1 text-left text-xs transition-colors ${
                selectedCategory === 'All'
                  ? 'font-bold text-[#0047B3]'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              <span>All Objects</span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                ({products.length})
              </span>
            </button>
          </li>
          {categories.map((cat) => {
            const active = selectedCategory === cat.id;
            const count = getCategoryCount(cat.id);
            return (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`flex w-full items-center justify-between py-1 text-left text-xs transition-colors ${
                    active
                      ? 'font-bold text-[#0047B3]'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    ({count})
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Tags Filter */}
      <div className="border-t border-slate-200 pt-5">
        <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900">
          Tags
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {allTags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag(active ? null : tag)}
                className={`rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-[#0047B3] bg-[#0047B3] text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reset Button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onReset}
          className="min-h-[38px] w-full rounded-lg bg-[#0047B3] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#0052CC]"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
