import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Heart,
  Layers,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { ProductImage } from '../components/ProductImage';
import { getCanonicalOrigin, SeoHead } from '../components/SeoHead';
import { PageTransition, STUDIO_EASE } from '../components/MotionPrimitives';
import { VariantSelector } from '../components/VariantSelector';

type DetailTab = 'details' | 'materials' | 'craft' | 'shipping';

const HIGHLIGHT_ICONS = [Sparkles, Layers, Award, ShieldCheck, Check];

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const {
    catalogLoading,
    getProductBySlug,
    getRelatedProducts,
    getCategoryPath,
  } = useStore();
  const product = slug ? getProductBySlug(slug) : undefined;
  const {
    addToCart,
    toggleSaved,
    isSaved,
    formatPrice,
  } = useCart();

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedImageIdx, setSelectedImageIdx] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<DetailTab>('details');
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const thumbRailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id ?? 'standard');
      setSelectedImageIdx(0);
      setQuantity(1);
      setActiveTab('details');
      setAddedFeedback(false);
      setLightboxOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [product]);

  const relatedProducts = useMemo(
    () => (product ? getRelatedProducts(product.slug, 4) : []),
    [product, getRelatedProducts]
  );

  const productStructuredData = useMemo(() => {
    if (!product) return undefined;
    const origin = getCanonicalOrigin();
    const productUrl = `${origin}/product/${product.slug}`;
    const categoryPath = getCategoryPath(product.category);
    const categoryUrl = `${origin}${categoryPath}`;
    const imageUrl = product.image.startsWith('http')
      ? product.image
      : `${origin}${product.image}`;

    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        image: imageUrl ? [imageUrl] : [],
        description: product.seoDescription || product.tagline || product.description,
        sku: product.sku,
        brand: {
          '@type': 'Brand',
          name: 'Fifty Dollar Shop',
        },
        offers: {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'USD',
          price: '50.00',
          availability: 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: {
              '@type': 'MonetaryAmount',
              value: '0.00',
              currency: 'USD',
            },
            shippingDestination: {
              '@type': 'DefinedRegion',
              addressCountry: 'US',
            },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: {
                '@type': 'QuantitativeValue',
                minValue: 0,
                maxValue: 1,
                unitCode: 'DAY',
              },
              transitTime: {
                '@type': 'QuantitativeValue',
                minValue: 5,
                maxValue: 7,
                unitCode: 'DAY',
              },
            },
          },
        },
        ...(product.reviewCount > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: product.rating,
                reviewCount: product.reviewCount,
              },
            }
          : {}),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${origin}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: product.category,
            item: categoryUrl,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: product.name,
            item: productUrl,
          },
        ],
      },
    ];
  }, [product, getCategoryPath]);

  if (catalogLoading && !product) {
    return (
      <PageTransition>
        <div className="mx-auto max-w-4xl px-4 py-24 text-center sm:px-6">
          <RefreshCw className="mx-auto h-7 w-7 animate-spin text-[#0047B3]" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            Loading live product details...
          </p>
        </div>
      </PageTransition>
    );
  }

  if (!product) {
    return (
      <PageTransition>
        <SeoHead
          title="Product Not Found – Fifty Dollar Shop"
          description="The requested product could not be located. Browse our curated $50.00 live collection."
          canonicalPath="/shop"
        />
        <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
          <h1 className="font-display text-3xl font-bold text-slate-950">
            Product not found
          </h1>
          <p className="mt-3 text-base text-slate-600">
            This product may have moved or is currently unavailable. Explore all live $50 products in our shop.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0047B3] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#00358A]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Shop</span>
          </Link>
        </div>
      </PageTransition>
    );
  }

  const gallery =
    product.galleryImages && product.galleryImages.length > 0
      ? product.galleryImages
      : product.image
        ? [product.image]
        : [];
  const activeStageImage = gallery[selectedImageIdx] ?? product.image;
  const detailFeatureImage = gallery[1] ?? gallery[0] ?? product.image;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0] ?? {
      id: 'standard',
      name: 'Studio Standard',
      swatchHex: '#0047B3',
      editionNote: '',
    };

  const saved = isSaved(product.id);
  const hasDiscount = product.compareAtPrice > product.price;
  const savingsPct = hasDiscount
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;

  const handleAddToCart = () => {
    addToCart(product, activeVariant.id, quantity, true);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1500);
  };

  const handleCycleNextThumb = () => {
    if (gallery.length <= 1) return;
    const nextIdx = (selectedImageIdx + 1) % gallery.length;
    setSelectedImageIdx(nextIdx);
    thumbRailRef.current?.scrollBy({ top: 96, behavior: 'smooth' });
  };

  const filledStars = Math.round(product.rating || 5);

  return (
    <PageTransition>
      <SeoHead
        title={product.seoTitle}
        description={product.seoDescription}
        keywords={product.seoKeywords}
        canonicalPath={`/product/${product.slug}`}
        ogType="product"
        ogImage={product.image}
        preloadImage={product.image}
        structuredData={productStructuredData}
      />

      <div className="bg-white pb-24 pt-6 sm:pb-20 sm:pt-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* Subtle Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-2 text-xs text-slate-500"
          >
            <Link to="/" className="hover:text-[#0047B3]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to={getCategoryPath(product.category)} className="hover:text-[#0047B3]">
              {product.category}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate font-medium text-slate-900">{product.name}</span>
          </nav>

          {/* Top Product Split: Left Vertical Thumbnails + Large Stage | Right Details & Buy Box */}
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
            {/* LEFT 7 COLS: Vertical Thumbnail Rail + Main Image Card */}
            <div className="lg:col-span-7">
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
                {/* Vertical Thumbnail Rail */}
                {gallery.length > 1 && (
                  <div className="flex flex-row items-center gap-2.5 sm:w-20 sm:shrink-0 sm:flex-col">
                    <div
                      ref={thumbRailRef}
                      className="flex flex-1 flex-row gap-2.5 overflow-x-auto sm:max-h-[460px] sm:flex-col sm:overflow-y-auto shop-filter-scroll"
                    >
                      {gallery.map((imgUrl, idx) => {
                        const active = selectedImageIdx === idx;
                        return (
                          <button
                            key={`${imgUrl}-${idx}`}
                            type="button"
                            onClick={() => setSelectedImageIdx(idx)}
                            aria-label={`View product image ${idx + 1}`}
                            className={`aspect-square w-16 shrink-0 overflow-hidden rounded-xl bg-[#F5F6F8] transition-all sm:w-full ${
                              active
                                ? 'border-2 border-[#021B4D] shadow-xs'
                                : 'border border-slate-200 opacity-80 hover:border-slate-400 hover:opacity-100'
                            }`}
                          >
                            <ProductImage
                              src={imgUrl}
                              alt={`${product.name} thumbnail ${idx + 1}`}
                              title={product.name}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={handleCycleNextThumb}
                      aria-label="Next product photo"
                      className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition-colors hover:border-[#021B4D] hover:text-[#021B4D] sm:flex"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {/* Main Large Photo Stage */}
                <div className="relative flex-1 overflow-hidden rounded-2xl border border-slate-200/70 bg-[#F5F6F8]">
                  <div className="aspect-square w-full">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`${product.id}-${selectedImageIdx}`}
                        initial={{ opacity: 0.5 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0.5 }}
                        transition={{ duration: 0.2 }}
                        className="h-full w-full"
                      >
                        <ProductImage
                          src={activeStageImage}
                          alt={product.imageAlt || product.name}
                          title={product.name}
                          priority
                          className="h-full w-full object-cover"
                        />
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Bottom-Right Zoom Trigger */}
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Open enlarged photo"
                    className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-700 shadow-md backdrop-blur-xs transition-transform hover:scale-105 hover:text-[#0047B3]"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT 5 COLS: Clean Editorial Title, Rating, Price, Variants & CTA */}
            <div className="lg:col-span-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  {product.statusLabel || product.category}
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  SKU {product.sku}
                </span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl text-balance">
                {product.name}
              </h1>

              {/* Star Rating */}
              <div className="mt-3 flex items-center gap-2 text-xs">
                <div className="flex items-center gap-0.5 text-slate-950">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`h-3.5 w-3.5 ${
                        idx < filledStars
                          ? 'fill-[#FFC20E] text-[#FFC20E]'
                          : 'fill-slate-200 text-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-semibold text-slate-800 tabular-nums">
                  {product.rating.toFixed(1)}
                </span>
                <span className="text-slate-500">
                  ({product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'})
                </span>
              </div>

              {/* Price + Compare + Flat Badge */}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="font-mono text-3xl font-bold tracking-tight text-slate-950 tabular-nums">
                  {formatPrice(product.price)}
                </span>
                {hasDiscount && (
                  <span className="font-mono text-base text-slate-400 line-through tabular-nums">
                    {formatPrice(product.compareAtPrice)}
                  </span>
                )}
                <span className="rounded-md bg-[#021B4D] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                  {hasDiscount ? `${savingsPct}% OFF` : 'Flat $50'}
                </span>
              </div>

              {/* Short Summary */}
              {(product.tagline || product.description) && (
                <p className="mt-4 text-sm leading-relaxed text-slate-600">
                  {product.tagline || product.description}
                </p>
              )}

              <hr className="my-5 border-slate-200/80" />

              {/* Variants / Swatches / Options */}
              {(product.variants.length > 1 || (product.optionGroups?.length ?? 0) > 0) && (
                <div className="mb-5">
                  <VariantSelector
                    product={product}
                    selectedVariantId={activeVariant.id}
                    onSelectVariant={setSelectedVariantId}
                  />
                </div>
              )}

              {/* Quantity Row */}
              <div className="mb-5 flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-slate-900">
                  Quantity
                </span>
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-9 w-9 items-center justify-center text-slate-600 hover:text-slate-950"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center font-mono text-xs font-bold text-slate-950 tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    aria-label="Increase quantity"
                    className="flex h-9 w-9 items-center justify-center text-slate-600 hover:text-slate-950"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Primary Add to Cart + Heart Wishlist Button */}
              <div className="flex items-center gap-3">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleAddToCart}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#021B4D] px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0047B3]"
                >
                  {addedFeedback ? (
                    <>
                      <Check className="h-4 w-4 text-[#FFC20E]" />
                      <span>Added to Cart</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      <span>
                        Add to Cart · {formatPrice(product.price * quantity)}
                      </span>
                    </>
                  )}
                </motion.button>

                <button
                  type="button"
                  onClick={() => toggleSaved(product)}
                  aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    saved
                      ? 'border-red-200 bg-red-50 text-red-600'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-[#021B4D] hover:text-[#021B4D]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                </button>
              </div>

              {/* 3 Trust Guarantees Strip (Matching Screenshot Bottom Row) */}
              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-200/80 pt-5">
                <div className="flex items-start gap-2">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-900">Free Shipping</p>
                    <p className="text-[10px] leading-tight text-slate-500">All US orders</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-900">Easy Returns</p>
                    <p className="text-[10px] leading-tight text-slate-500">30-day return policy</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-900">Secure Payment</p>
                    <p className="text-[10px] leading-tight text-slate-500">100% protected</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Middle Section: Horizontal Tabs + 2-Col Details & Wide Macro Feature Image */}
          <section className="mt-14 border-t border-slate-200/80 pt-2">
            {/* Horizontal Tab Bar */}
            <div
              role="tablist"
              aria-label="Product information tabs"
              className="flex flex-wrap gap-6 border-b border-slate-200/90 sm:gap-8"
            >
              {(
                [
                  { id: 'details', label: 'Details' },
                  { id: 'materials', label: 'Specifications' },
                  { id: 'craft', label: 'Care & Craft' },
                  { id: 'shipping', label: 'Shipping & Returns' },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative py-3.5 text-xs font-semibold transition-colors sm:text-sm ${
                      isActive
                        ? 'text-slate-950'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                    {isActive && (
                      <motion.span
                        layoutId="product-detail-tab-underline"
                        transition={{ duration: 0.2, ease: STUDIO_EASE }}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[#021B4D]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tab Content Split: Copy & Bullets Left | Wide Feature Image Right */}
            <div className="mt-8 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-6">
                {activeTab === 'details' && (
                  <div>
                    <p className="text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                      {product.description || product.tagline}
                    </p>
                    {product.highlights.length > 0 && (
                      <ul className="mt-6 space-y-3">
                        {product.highlights.map((item, idx) => {
                          const Icon = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length];
                          return (
                            <li
                              key={item}
                              className="flex items-start gap-3 text-sm text-slate-700"
                            >
                              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#0047B3]" />
                              <span>{item}</span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}

                {activeTab === 'materials' && (
                  <div className="divide-y divide-slate-200/80 border-y border-slate-200/80">
                    {product.specs.map((spec) => (
                      <div
                        key={spec.label}
                        className="flex items-center justify-between gap-4 py-3 text-sm"
                      >
                        <span className="text-slate-500">{spec.label}</span>
                        <span className="font-mono font-semibold text-slate-950 tabular-nums">
                          {spec.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'craft' && (
                  <div className="space-y-4 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                    <p>{product.craftStory}</p>
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFD] p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#0047B3]">
                        Care Instructions
                      </p>
                      <p className="mt-1.5 text-sm text-slate-700">
                        {product.careInstructions}
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === 'shipping' && (
                  <div className="space-y-4 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                    <p>
                      {product.shippingSummary}. Every order ships free within the United States with 0–1 day handling and 5–7 day insured delivery.
                    </p>
                    <ul className="space-y-2.5 text-sm text-slate-600">
                      <li className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 text-[#0047B3]" />
                        <span>$50.00 flat checkout pricing with zero surprise shipping fees</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 text-[#0047B3]" />
                        <span>30-day easy returns &amp; exchanges on unused items</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 text-[#0047B3]" />
                        <span>Protected Stripe &amp; card payment encryption</span>
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              <div className="lg:col-span-6">
                <div className="mx-auto aspect-square w-full max-w-[440px] overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F5F6F8] lg:ml-auto">
                  <ProductImage
                    src={detailFeatureImage}
                    alt={`${product.name} craftsmanship close-up`}
                    title={product.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Verified Collector Reviews (if available) */}
          {product.reviews.length > 0 && (
            <section className="mt-16 border-t border-slate-200/80 pt-12">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-950">
                    Customer Reviews
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Rated{' '}
                    <span className="font-mono font-semibold text-slate-950 tabular-nums">
                      {product.rating.toFixed(1)}/5.0
                    </span>{' '}
                    across {product.reviewCount} verified orders.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                {product.reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5 text-[#FFC20E]">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        {rev.date}
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-sm font-bold text-slate-950">
                      {rev.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {rev.comment}
                    </p>
                    <div className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900">{rev.author}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{rev.verifiedVariant}</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* You May Also Like (4-Column Clean Product Row Matching Screenshot) */}
          {relatedProducts.length > 0 && (
            <section className="mt-16 border-t border-slate-200/80 pt-12">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold text-slate-950 sm:text-2xl">
                  You May Also Like
                </h2>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 transition-colors hover:text-[#0047B3]"
                >
                  <span>View All</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
                {relatedProducts.map((rel) => {
                  const relSaved = isSaved(rel.id);
                  return (
                    <article key={rel.id} className="group flex flex-col">
                      <Link
                        to={`/product/${rel.slug}`}
                        className="relative aspect-square w-full overflow-hidden rounded-xl border border-slate-200/70 bg-[#F5F6F8]"
                      >
                        <ProductImage
                          src={rel.image}
                          alt={rel.imageAlt || rel.name}
                          title={rel.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </Link>
                      <div className="mt-2.5 flex items-start justify-between gap-2 px-0.5">
                        <Link to={`/product/${rel.slug}`} className="min-w-0 flex-1">
                          <h3 className="truncate font-display text-xs font-semibold text-slate-950 group-hover:text-[#0047B3] sm:text-sm">
                            {rel.name}
                          </h3>
                          <p className="mt-0.5 font-mono text-xs font-bold text-slate-700 tabular-nums">
                            {formatPrice(rel.price)}
                          </p>
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleSaved(rel)}
                          aria-label={relSaved ? `Remove ${rel.name} from wishlist` : `Save ${rel.name}`}
                          className={`mt-0.5 shrink-0 transition-colors ${
                            relSaved ? 'text-red-500' : 'text-slate-400 hover:text-slate-800'
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${relSaved ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      <AnimatePresence>
        {lightboxOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Full screen product image"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxOpen(false)}
              className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.25, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close full-screen preview"
                className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-lg bg-white/90 text-slate-800 shadow-sm hover:bg-white"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="aspect-square w-full bg-slate-100">
                <ProductImage
                  src={activeStageImage}
                  alt={product.imageAlt || product.name}
                  title={product.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
                <span className="font-display text-sm font-semibold text-slate-950">
                  {product.name} · {activeVariant.name}
                </span>
                <span className="font-mono text-sm font-bold text-[#0047B3] tabular-nums">
                  {formatPrice(product.price)}
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Compact Sticky Mobile Buy Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-slate-950">
              {product.name}
            </p>
            <p className="font-mono text-xs font-bold text-[#021B4D] tabular-nums">
              {formatPrice(product.price * quantity)} ({quantity})
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            className="min-h-[42px] shrink-0 rounded-xl bg-[#021B4D] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0047B3] whitespace-nowrap"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </PageTransition>
  );
}
