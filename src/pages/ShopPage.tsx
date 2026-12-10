import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ChevronRight,
  Heart,
  LayoutGrid,
  List,
  RefreshCw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { ProductCategory, ProductColorFamily } from '../data/products';
import { ProductImage } from '../components/ProductImage';
import { SeoHead } from '../components/SeoHead';
import { PageTransition, STUDIO_EASE } from '../components/MotionPrimitives';
import { CatalogFilterSidebar } from '../components/CatalogFilterSidebar';
import { ShopCatalogCard } from '../components/ShopCatalogCard';
import { useCart } from '../context/CartContext';
import { productBelongsToCategory, useStore } from '../context/StoreContext';

type SortOption = 'featured' | 'name-asc' | 'rating-desc' | 'savings-desc';
type ViewLayout = 'list' | 'grid-2' | 'grid-3' | 'grid-4';

export function ShopPage() {
  const { savedIds, addToCart, openQuickView, toggleSaved, isSaved, formatPrice } = useCart();
  const {
    products,
    categories,
    catalogLoading,
    catalogError,
    missingCredentials,
    refreshCatalog,
    getCategoryCount,
  } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryIds = useMemo(() => categories.map((c) => c.id), [categories]);

  const initialCategory = searchParams.get('category');
  const initialQuery = searchParams.get('q') ?? '';
  const initialSaved = searchParams.get('saved') === '1';

  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>(
    initialCategory || 'All'
  );
  const [selectedColor, setSelectedColor] = useState<ProductColorFamily | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [minRetailValue, setMinRetailValue] = useState<number>(0);
  const [savedOnly, setSavedOnly] = useState(initialSaved);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [viewLayout, setViewLayout] = useState<ViewLayout>('grid-3');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    if (
      !catalogLoading &&
      selectedCategory !== 'All' &&
      categoryIds.length > 0 &&
      !categoryIds.some((id) => id.toLowerCase() === selectedCategory.toLowerCase())
    ) {
      setSelectedCategory('All');
    }
  }, [catalogLoading, categoryIds, selectedCategory]);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    const paramQ = searchParams.get('q') ?? '';
    const paramSaved = searchParams.get('saved') === '1';

    if (paramCat) {
      const matched = categories.find(
        (c) =>
          c.id.toLowerCase() === paramCat.toLowerCase() ||
          c.slug.toLowerCase() === paramCat.toLowerCase()
      );
      if (matched) {
        setSelectedCategory(matched.id);
      } else if (!catalogLoading && categoryIds.length > 0) {
        setSelectedCategory('All');
      }
    } else {
      setSelectedCategory('All');
    }
    setSearchQuery(paramQ);
    setSavedOnly(paramSaved);
  }, [searchParams, categories, categoryIds, catalogLoading]);

  const handleCategoryChange = (cat: 'All' | ProductCategory) => {
    setSelectedCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') {
      next.delete('category');
    } else {
      next.set('category', cat);
    }
    setSearchParams(next, { replace: true });
  };

  const handleSavedToggle = () => {
    const nextVal = !savedOnly;
    setSavedOnly(nextVal);
    const next = new URLSearchParams(searchParams);
    if (nextVal) {
      next.set('saved', '1');
    } else {
      next.delete('saved');
    }
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedColor(null);
    setSelectedFormat(null);
    setSelectedTag(null);
    setMinRetailValue(0);
    setSavedOnly(false);
    setSearchQuery('');
    setSortBy('featured');
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'All' ||
        productBelongsToCategory(product, selectedCategory);
      const matchesColor =
        !selectedColor || product.colorFamily === selectedColor;
      const matchesFormat =
        !selectedFormat || product.formatLabel === selectedFormat;
      const matchesTag =
        !selectedTag || product.tags.includes(selectedTag);
      const matchesValue =
        minRetailValue === 0 || product.compareAtPrice >= minRetailValue;
      const matchesSaved = !savedOnly || savedIds.includes(product.id);
      const matchesQuery =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        (product.categories?.some((c) => c.toLowerCase().includes(query)) ?? false) ||
        product.tagline.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.tags.some((t) => t.toLowerCase().includes(query));

      return (
        matchesCategory &&
        matchesColor &&
        matchesFormat &&
        matchesTag &&
        matchesValue &&
        matchesSaved &&
        matchesQuery
      );
    });

    switch (sortBy) {
      case 'name-asc':
        return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
      case 'rating-desc':
        return [...filtered].sort((a, b) => b.rating - a.rating);
      case 'savings-desc':
        return [...filtered].sort((a, b) => b.compareAtPrice - a.compareAtPrice);
      default:
        return filtered;
    }
  }, [
    products,
    selectedCategory,
    selectedColor,
    selectedFormat,
    selectedTag,
    minRetailValue,
    savedOnly,
    savedIds,
    searchQuery,
    sortBy,
  ]);

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (selectedCategory !== 'All') {
    activeChips.push({
      key: 'cat',
      label: selectedCategory.toUpperCase(),
      onRemove: () => handleCategoryChange('All'),
    });
  }
  if (selectedColor) {
    activeChips.push({
      key: 'color',
      label: `COLOR: ${selectedColor.toUpperCase()}`,
      onRemove: () => setSelectedColor(null),
    });
  }
  if (selectedFormat) {
    activeChips.push({
      key: 'format',
      label: selectedFormat.toUpperCase(),
      onRemove: () => setSelectedFormat(null),
    });
  }
  if (selectedTag) {
    activeChips.push({
      key: 'tag',
      label: selectedTag.toUpperCase(),
      onRemove: () => setSelectedTag(null),
    });
  }
  if (savedOnly) {
    activeChips.push({
      key: 'saved',
      label: 'SAVED WISHLIST',
      onRemove: handleSavedToggle,
    });
  }
  if (searchQuery.trim()) {
    activeChips.push({
      key: 'query',
      label: `"${searchQuery.trim().toUpperCase()}"`,
      onRemove: () => {
        setSearchQuery('');
        const next = new URLSearchParams(searchParams);
        next.delete('q');
        setSearchParams(next, { replace: true });
      },
    });
  }

  const shopStructuredData = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Shop Live Catalog – Fifty Dollar Shop',
      description:
        'Browse all live products synced from our WooCommerce store, every item priced strictly at $50.00 flat.',
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: products.length,
        itemListElement: products.map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${window.location.origin}/product/${p.slug}`,
          name: p.name,
        })),
      },
    }),
    [products]
  );

  const gridClass =
    viewLayout === 'list'
      ? 'grid grid-cols-1 gap-5'
      : viewLayout === 'grid-2'
        ? 'grid grid-cols-1 gap-6 sm:grid-cols-2'
        : viewLayout === 'grid-4'
          ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          : 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3';

  const categoryGridClass =
    categories.length <= 3
      ? 'mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3'
      : categories.length === 4
        ? 'mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4'
        : 'mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6';

  const renderFilterSidebarContent = () => (
    <CatalogFilterSidebar
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      minRetailValue={minRetailValue}
      onMinRetailValueChange={setMinRetailValue}
      selectedColor={selectedColor}
      onSelectColor={setSelectedColor}
      selectedFormat={selectedFormat}
      onSelectFormat={setSelectedFormat}
      selectedCategory={selectedCategory}
      onSelectCategory={handleCategoryChange}
      selectedTag={selectedTag}
      onSelectTag={setSelectedTag}
      onReset={resetFilters}
    />
  );

  return (
    <PageTransition>
      <SeoHead
        title={
          selectedCategory === 'All'
            ? 'Shop – Fifty Dollar Shop'
            : `${selectedCategory} ($50 Flat) – Fifty Dollar Shop`
        }
        description="Browse live products across Merry Christmas, New Year 2027, and Curated Gifts — every item fixed strictly at $50.00 flat."
        keywords={[
          'Fifty Dollar Shop catalog',
          'Shop With Category',
          'Merry Christmas gifts',
          'New Year 2027',
          'Curated Gifts $50',
        ]}
        canonicalPath="/shop"
        structuredData={shopStructuredData}
      />

      {/* Centered Editorial Shop Hero Section */}
      <section className="relative overflow-hidden border-b border-[#021B4D]/20 bg-gradient-to-br from-[#021847] via-[#04368A] to-[#0047B3] py-12 text-white sm:py-14 lg:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,194,14,0.14)_0%,transparent_60%)]"
        />

        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-blue-100/85"
          >
            <Link to="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-blue-200/50" />
            <Link
              to="/shop"
              onClick={() => handleCategoryChange('All')}
              className="transition-colors hover:text-white"
            >
              Shop
            </Link>
            {selectedCategory !== 'All' && (
              <>
                <ChevronRight className="h-3.5 w-3.5 text-blue-200/50" />
                <span className="font-semibold text-[#FFC20E]">
                  {selectedCategory}
                </span>
              </>
            )}
          </nav>

          <h1 className="mt-3.5 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[44px] lg:leading-[1.12]">
            {selectedCategory === 'All'
              ? 'Shop Live Collection'
              : selectedCategory}
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-blue-100/90 sm:text-base">
            Synced live from our WooCommerce store. Every single product across all categories is fixed strictly at{' '}
            <span className="font-semibold text-[#FFC20E]">{formatPrice(50)} flat</span>.
          </p>
        </div>
      </section>

      {/* Main 2-Column Catalog Container */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* Desktop Left Filter Sidebar */}
          <aside
            aria-label="Product filters"
            className="hidden lg:sticky lg:top-24 lg:col-span-3 lg:block"
          >
            <div className="shop-filter-scroll max-h-[calc(100vh-7.5rem)] lg:max-h-[560px] xl:max-h-[600px] overflow-y-scroll overscroll-contain rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
              {renderFilterSidebarContent()}
            </div>
          </aside>

          {/* Right Main Area */}
          <div className="lg:col-span-9">
            {/* Browse Categories Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0047B3]">
                    Live Categories · $50 Flat
                  </span>
                  <h2 className="mt-0.5 font-display text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
                    Browse Categories
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void refreshCatalog(true)}
                    disabled={catalogLoading}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:border-[#0047B3] hover:text-[#0047B3] disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${catalogLoading ? 'animate-spin' : ''}`} />
                    <span>Sync Live</span>
                  </button>
                  {selectedCategory !== 'All' && (
                    <button
                      type="button"
                      onClick={() => handleCategoryChange('All')}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#0047B3]/25 bg-[#EEF4FF] px-3 py-1 text-xs font-semibold text-[#0047B3] hover:bg-[#0047B3] hover:text-white"
                    >
                      Show All ({products.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-[#0047B3] hover:text-[#0047B3] lg:hidden"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Filters</span>
                  </button>
                </div>
              </div>

              {categories.length > 0 && (
                <div className={categoryGridClass}>
                  {categories.map((cat) => {
                    const active = selectedCategory.toLowerCase() === cat.id.toLowerCase();
                    const count = getCategoryCount(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategoryChange(active ? 'All' : cat.id)}
                        className={`group flex items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                          active
                            ? 'border-[#0047B3] bg-[#EEF4FF]/70 ring-1 ring-[#0047B3]/30 shadow-md'
                            : 'border-slate-200 bg-[#F8FAFD] hover:border-[#0047B3]/40 hover:bg-white hover:shadow-sm'
                        }`}
                      >
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white">
                          <ProductImage
                            src={cat.image}
                            alt={cat.label}
                            title={cat.label}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <span
                            className={`block truncate font-display text-sm font-bold ${
                              active
                                ? 'text-[#0047B3]'
                                : 'text-slate-900 group-hover:text-[#0047B3]'
                            }`}
                          >
                            {cat.label}
                          </span>
                          <span className="mt-0.5 block font-mono text-[11px] text-slate-500 tabular-nums">
                            {count} {count === 1 ? 'Product' : 'Products'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Chips + Results Count + Sort + Categories Dropdown + View Modes */}
            <div className="mt-8 flex flex-col justify-between gap-3 border-y border-slate-200 py-3.5 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-950"
                  >
                    <span>{chip.label}</span>
                    <X className="h-3 w-3 text-slate-400" />
                  </button>
                ))}

                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  Showing {filteredProducts.length > 0 ? 1 : 0}–{filteredProducts.length} of{' '}
                  {products.length} Results
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSavedToggle}
                  className={`inline-flex min-h-[34px] items-center gap-1 rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                    savedOnly
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} />
                  <span>Saved ({savedIds.length})</span>
                </button>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort products"
                  className="min-h-[34px] rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-[#0047B3] focus:outline-none"
                >
                  <option value="featured">Default sorting</option>
                  <option value="name-asc">Name (A–Z)</option>
                  <option value="rating-desc">Highest Rated</option>
                  <option value="savings-desc">Regular Value</option>
                </select>

                <select
                  value={selectedCategory}
                  onChange={(e) =>
                    handleCategoryChange(e.target.value as 'All' | ProductCategory)
                  }
                  aria-label="Select category"
                  className="min-h-[34px] rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-[#0047B3] focus:outline-none"
                >
                  <option value="All">Categories (All)</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label} ({getCategoryCount(cat.id)})
                    </option>
                  ))}
                </select>

                {/* View Mode Toggle Icons */}
                <div className="hidden items-center gap-1 border-l border-slate-200 pl-3 sm:flex">
                  <button
                    type="button"
                    onClick={() => setViewLayout('list')}
                    aria-label="List view"
                    className={`flex h-8 w-8 items-center justify-center rounded transition-colors ${
                      viewLayout === 'list'
                        ? 'bg-[#0047B3] text-white'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewLayout('grid-2')}
                    aria-label="2-column grid view"
                    className={`flex h-8 w-8 items-center justify-center rounded text-xs font-bold transition-colors ${
                      viewLayout === 'grid-2'
                        ? 'bg-[#0047B3] text-white'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    2×
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewLayout('grid-3')}
                    aria-label="3-column grid view"
                    className={`flex h-8 w-8 items-center justify-center rounded transition-colors ${
                      viewLayout === 'grid-3'
                        ? 'bg-[#0047B3] text-white'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewLayout('grid-4')}
                    aria-label="4-column grid view"
                    className={`hidden h-8 w-8 items-center justify-center rounded text-xs font-bold transition-colors xl:flex ${
                      viewLayout === 'grid-4'
                        ? 'bg-[#0047B3] text-white'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    4×
                  </button>
                </div>
              </div>
            </div>

            {/* Loading / Error / Product Grid */}
            <AnimatePresence mode="wait">
              {catalogLoading && products.length === 0 ? (
                <motion.div
                  key="loading-shop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
                >
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-slate-200/70" />
                      <div className="mt-4 h-3 w-24 animate-pulse rounded bg-slate-200" />
                      <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                      <div className="mt-4 h-4 w-16 animate-pulse rounded bg-slate-200" />
                    </div>
                  ))}
                </motion.div>
              ) : catalogError ? (
                <motion.div
                  key="error-shop"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-10 rounded-xl border border-amber-200 bg-amber-50/70 px-6 py-12 text-center"
                >
                  <AlertCircle className="mx-auto h-8 w-8 text-amber-600" />
                  <h3 className="mt-3 font-display text-lg font-bold text-slate-950">
                    {missingCredentials
                      ? 'WooCommerce Store Connection Waiting on Secrets'
                      : 'Unable to Reach WooCommerce Store'}
                  </h3>
                  <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
                    {catalogError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void refreshCatalog(true)}
                    className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0047B3] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0052CC]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry Live Sync</span>
                  </button>
                </motion.div>
              ) : filteredProducts.length > 0 ? (
                <motion.div
                  layout
                  key={viewLayout}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className={`mt-7 ${gridClass}`}
                >
                  {filteredProducts.map((product, idx) => (
                    <ShopCatalogCard
                      key={product.id}
                      product={product}
                      index={idx}
                      isList={viewLayout === 'list'}
                      saved={isSaved(product.id)}
                      onToggleSave={() => toggleSaved(product)}
                      onQuickView={() => openQuickView(product)}
                      onAdd={() =>
                        addToCart(
                          product,
                          product.variants[0]?.id ?? 'standard',
                          1,
                          false
                        )
                      }
                    />
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  key="empty-shop"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-10 rounded-xl border border-slate-200 bg-white px-6 py-16 text-center"
                >
                  <h3 className="font-display text-lg font-bold text-slate-950">
                    {products.length === 0
                      ? 'No live products returned from WooCommerce'
                      : 'No products match the current filters'}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    {products.length === 0
                      ? 'Check your WooCommerce published products and try syncing again.'
                      : 'Clear one or more active filters to explore the full $50 lineup.'}
                  </p>
                  <button
                    type="button"
                    onClick={products.length === 0 ? () => void refreshCatalog(true) : resetFilters}
                    className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-[#0047B3] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0052CC]"
                  >
                    {products.length === 0 ? 'Refresh Store' : 'Reset Filters'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Product filters"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFiltersOpen(false)}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: STUDIO_EASE }}
              className="relative z-10 flex h-full w-full max-w-xs flex-col bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <span className="font-display text-base font-bold text-slate-950">
                  Filter Catalog
                </span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                {renderFilterSidebarContent()}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
