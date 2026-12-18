import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers,
  Maximize2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { ProductImage } from '../components/ProductImage';
import { ProductCard } from '../components/ProductCard';
import { getCanonicalOrigin, SeoHead } from '../components/SeoHead';
import { PageTransition, STUDIO_EASE } from '../components/MotionPrimitives';
import { VariantSelector } from '../components/VariantSelector';

type StageViewMode = 'studio' | 'blueprint';
type AccordionKey = 'materials' | 'craft' | 'delivery' | null;

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const {
    products,
    catalogLoading,
    storeSettings,
    getProductBySlug,
    getRelatedProducts,
    getCategoryPath,
  } = useStore();
  const product = slug ? getProductBySlug(slug) : undefined;
  const {
    totalCount,
    openDrawer,
    addToCart,
    toggleSaved,
    isSaved,
    formatPrice,
  } = useCart();

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedImageIdx, setSelectedImageIdx] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [tiltDeg, setTiltDeg] = useState<number>(0);
  const [stageMode, setStageMode] = useState<StageViewMode>('studio');
  const [activeHotspot, setActiveHotspot] = useState<number | null>(null);
  const [openAccordion, setOpenAccordion] = useState<AccordionKey>('materials');
  const [pairedIds, setPairedIds] = useState<string[]>([]);
  const [benchSearchOpen, setBenchSearchOpen] = useState(false);
  const [benchQuery, setBenchQuery] = useState('');
  const [confirmedSpecs, setConfirmedSpecs] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const benchScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id ?? 'standard');
      setSelectedImageIdx(0);
      setQuantity(1);
      setZoomLevel(1);
      setTiltDeg(0);
      setStageMode('studio');
      setActiveHotspot(null);
      setOpenAccordion('materials');
      setPairedIds([]);
      setBenchSearchOpen(false);
      setBenchQuery('');
      setConfirmedSpecs(false);
      setAddedFeedback(false);
      setLightboxOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [product]);

  const relatedProducts = useMemo(
    () => (product ? getRelatedProducts(product.slug, 3) : []),
    [product, getRelatedProducts]
  );

  const companionSuggestions = useMemo(
    () => (product ? products.filter((p) => p.id !== product.id).slice(0, 2) : []),
    [product, products]
  );

  const benchItems = useMemo(() => {
    const q = benchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [benchQuery, products]);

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

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0] ?? {
      id: 'standard',
      name: 'Studio Standard',
      swatchHex: '#0047B3',
      image: product.image,
    };
  const saved = isSaved(product.id);
  const hasDiscount = product.compareAtPrice > product.price;
  const savingsPct = hasDiscount
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;

  const selectedUnitCount = quantity + pairedIds.length;
  const totalSelectedPrice = selectedUnitCount * product.price;
  const freeShippingUnlocked = true;

  const toggleCompanionPair = (id: string) => {
    setPairedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddAllToBag = () => {
    addToCart(product, activeVariant.id, quantity, pairedIds.length === 0);
    pairedIds.forEach((pid, idx) => {
      const comp = products.find((p) => p.id === pid);
      if (comp) {
        addToCart(
          comp,
          comp.variants[0]?.id ?? 'default',
          1,
          idx === pairedIds.length - 1
        );
      }
    });
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1500);
  };

  const scrollBench = (dir: 'left' | 'right') => {
    if (!benchScrollRef.current) return;
    benchScrollRef.current.scrollBy({
      left: dir === 'left' ? -220 : 220,
      behavior: 'smooth',
    });
  };

  const hotspots = [
    {
      id: 0,
      top: '38%',
      left: '44%',
      title: product.specs[0]?.label ?? 'Craft Grade',
      detail: product.highlights[0],
    },
    {
      id: 1,
      top: '64%',
      left: '56%',
      title: product.specs[2]?.label ?? 'Studio Build',
      detail: product.highlights[1] ?? product.highlights[0],
    },
  ];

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

      {/* Interactive Studio Workspace Canvas */}
      <div className="bg-[#EEF2F7] px-3 pb-14 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <div className="mx-auto max-w-7xl rounded-[28px] border border-slate-200/80 bg-[#F4F6FA] p-4 shadow-[0_24px_60px_-24px_rgba(2,27,77,0.18)] sm:p-6 lg:p-8">
          {/* Top Studio Header Strip (Matching Reference) */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 pb-4">
            <div className="flex items-center gap-4">
              <div>
                <p className="font-display text-sm font-bold text-[#021B4D] sm:text-base">
                  Product Gallery &amp; Details
                </p>
                <Link
                  to={`/shop?category=${encodeURIComponent(product.category)}`}
                  className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-[#0047B3]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Back to {product.category}</span>
                </Link>
              </div>
            </div>

            <div className="hidden text-center md:block">
              <span className="font-display text-lg font-bold tracking-wider uppercase text-[#021B4D]">
                FIFTY DOLLAR SHOP
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openDrawer}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-[#021B4D] shadow-2xs transition-colors hover:border-[#0047B3]"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-[#0047B3]" />
                <span>Bag ({totalCount})</span>
              </button>
              <button
                type="button"
                onClick={() => toggleSaved(product)}
                aria-label={saved ? 'Remove from saved' : 'Save object'}
                className={`flex h-9 w-9 items-center justify-center rounded-full border bg-white transition-colors ${
                  saved
                    ? 'border-red-200 text-red-600'
                    : 'border-slate-200 text-slate-600 hover:border-[#0047B3] hover:text-[#0047B3]'
                }`}
              >
                <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          {/* Main 12-Column Interactive Studio Split */}
          <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* LEFT 7 COLUMNS: Interactive Product Stage + Circular Loupe + Bottom "On the Bench" Carousel */}
            <div className="flex flex-col gap-5 lg:col-span-7">
              <div className="relative flex min-h-[420px] flex-col justify-between overflow-hidden rounded-[22px] bg-[#E8ECF3] p-4 sm:min-h-[500px] sm:p-6">
                {/* Left Vertical Zoom & Mode Controls */}
                <div className="absolute left-4 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setZoomLevel((z) => Math.min(1.5, Number((z + 0.25).toFixed(2))))
                    }
                    aria-label="Zoom in object"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-[#021B4D] shadow-sm transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setZoomLevel((z) => Math.max(1, Number((z - 0.25).toFixed(2))))
                    }
                    aria-label="Zoom out object"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-[#021B4D] shadow-sm transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStageMode((m) => (m === 'studio' ? 'blueprint' : 'studio'))
                    }
                    aria-label="Toggle product specifications view"
                    title={stageMode === 'studio' ? 'Product Specifications' : 'Photo View'}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-sm transition-colors ${
                      stageMode === 'blueprint'
                        ? 'border-[#0047B3] bg-[#0047B3] text-white'
                        : 'border-slate-200 bg-white text-[#021B4D] hover:border-[#0047B3]'
                    }`}
                  >
                    <Layers className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Fullscreen preview"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-[#021B4D] shadow-sm transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Top-Right Circular Material Zoom Loupe (Matching Reference Detail Circle) */}
                <div className="absolute right-4 top-4 z-20 flex flex-col items-center gap-1.5 sm:right-6 sm:top-6">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => (z > 1 ? 1 : 1.5))}
                    title="Toggle macro texture loupe"
                    className="group relative h-20 w-20 overflow-hidden rounded-full border-2 border-white bg-white shadow-lg ring-2 ring-[#0047B3]/30 transition-transform hover:scale-105 sm:h-28 sm:w-28"
                  >
                    <ProductImage
                      src={activeStageImage}
                      alt={`${product.name} detail zoom`}
                      title={product.name}
                      className="h-full w-full scale-[2.1] object-cover transition-transform duration-500 group-hover:scale-[2.35]"
                    />
                  </button>
                  <span className="rounded-full bg-white/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#021B4D] shadow-2xs">
                    Macro Detail
                  </span>
                </div>

                {/* Center Stage Display */}
                <div className="relative my-auto flex flex-1 items-center justify-center px-10 py-6 sm:px-14">
                  <AnimatePresence mode="wait">
                    {stageMode === 'blueprint' ? (
                      <motion.div
                        key="blueprint-stage"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.28, ease: STUDIO_EASE }}
                        className="flex w-full max-w-lg flex-col justify-between rounded-2xl bg-gradient-to-br from-[#02266E] to-[#021847] p-6 text-white shadow-xl"
                      >
                        <div className="flex items-center justify-between border-b border-white/15 pb-3">
                          <span className="font-mono text-xs text-blue-200">
                            SPECS · {product.sku}
                          </span>
                          <span className="font-mono text-xs font-bold text-[#FFC20E]">
                            $50.00 FLAT
                          </span>
                        </div>
                        <div className="my-5 grid grid-cols-2 gap-3">
                          {product.specs.map((spec) => (
                            <div
                              key={spec.label}
                              className="rounded-xl border border-white/15 bg-white/10 p-3"
                            >
                              <p className="text-[11px] text-blue-200">{spec.label}</p>
                              <p className="mt-0.5 font-mono text-xs font-semibold text-white tabular-nums">
                                {spec.value}
                              </p>
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-blue-100/80">
                          Click the Layers toggle on the left to return to photo view.
                        </p>
                      </motion.div>
                    ) : (
                      <motion.div
                        key={`photo-${product.id}-${selectedImageIdx}`}
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{
                          opacity: 1,
                          scale: zoomLevel,
                          rotate: tiltDeg,
                        }}
                        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                        className="relative w-full max-w-[440px]"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/80 bg-white shadow-[0_22px_50px_-14px_rgba(2,27,77,0.28)]">
                          <ProductImage
                            src={activeStageImage}
                            alt={product.imageAlt}
                            title={product.name}
                            priority
                            className="h-full w-full object-cover"
                          />
                        </div>

                        {/* Interactive Material Hotspot Pins (Gold / Blue accents matching Reference) */}
                        {hotspots.map((spot) => {
                          const isHot = activeHotspot === spot.id;
                          return (
                            <div
                              key={spot.id}
                              style={{ top: spot.top, left: spot.left }}
                              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveHotspot(isHot ? null : spot.id)
                                }
                                aria-label={`Inspect ${spot.title}`}
                                className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-white shadow-md transition-transform ${
                                  isHot
                                    ? 'scale-125 bg-[#FFC20E]'
                                    : 'bg-[#0047B3]/85 hover:scale-110'
                                }`}
                              >
                                <span className="h-2 w-2 rounded-full bg-white" />
                              </button>

                              <AnimatePresence>
                                {isHot && (
                                  <motion.div
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 4 }}
                                    className="absolute left-1/2 top-full z-20 mt-2 w-52 -translate-x-1/2 rounded-xl border border-slate-200 bg-white/95 p-2.5 text-left shadow-lg backdrop-blur-sm"
                                  >
                                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0047B3]">
                                      {spot.title}
                                    </p>
                                    <p className="mt-0.5 text-[11px] leading-snug text-slate-700">
                                      {spot.detail}
                                    </p>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Bottom Curved 360-Tilt Orbit Arrows */}
                <div className="relative z-10 flex items-center justify-center gap-10 pb-1">
                  <button
                    type="button"
                    onClick={() => setTiltDeg((d) => Math.max(-12, d - 6))}
                    aria-label="Tilt object left"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#021B4D] shadow-2xs transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Angle Left</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTiltDeg(0);
                      setZoomLevel(1);
                    }}
                    className="font-mono text-[11px] font-semibold text-slate-500 hover:text-[#0047B3]"
                  >
                    Reset View
                  </button>
                  <button
                    type="button"
                    onClick={() => setTiltDeg((d) => Math.min(12, d + 6))}
                    aria-label="Tilt object right"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#021B4D] shadow-2xs transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
                  >
                    <span>Angle Right</span>
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                </div>

                {gallery.length > 1 && (
                  <div className="relative z-10 mt-3 flex flex-wrap items-center justify-center gap-2">
                    {gallery.map((imgUrl, idx) => (
                      <button
                        key={`${imgUrl}-${idx}`}
                        type="button"
                        onClick={() => setSelectedImageIdx(idx)}
                        aria-label={`View image ${idx + 1}`}
                        className={`h-14 w-14 overflow-hidden rounded-xl border-2 bg-white transition-all ${
                          selectedImageIdx === idx
                            ? 'border-[#0047B3] shadow-sm'
                            : 'border-white/70 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <ProductImage
                          src={imgUrl}
                          alt={`${product.name} view ${idx + 1}`}
                          title={product.name}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Floating Shelf ("On the studio bench" — Matching "On a hanger" in Reference) */}
              <div className="rounded-[20px] border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-base font-bold text-[#021B4D]">
                    On the studio bench
                  </h2>
                  <div className="flex items-center gap-2">
                    {benchSearchOpen && (
                      <input
                        type="search"
                        value={benchQuery}
                        onChange={(e) => setBenchQuery(e.target.value)}
                        placeholder="Search more $50 finds..."
                        aria-label="Filter studio bench objects"
                        className="w-36 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-900 focus:border-[#0047B3] focus:outline-none"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setBenchSearchOpen((v) => !v)}
                      aria-label="Search studio objects"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0047B3]"
                    >
                      <Search className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollBench('left')}
                    aria-label="Scroll studio bench left"
                    className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:border-[#0047B3] hover:text-[#0047B3] sm:flex"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div
                    ref={benchScrollRef}
                    className="flex flex-1 items-center gap-3 overflow-x-auto py-1"
                  >
                    {benchItems.map((item) => {
                      const active = item.id === product.id;
                      return (
                        <Link
                          key={item.id}
                          to={`/product/${item.slug}`}
                          title={`${item.name} — $50.00`}
                          className={`group flex w-24 shrink-0 flex-col items-center rounded-xl border p-1.5 transition-all ${
                            active
                              ? 'border-2 border-[#0047B3] bg-[#EEF4FF]/60 shadow-xs'
                              : 'border-slate-200 bg-slate-50/70 hover:border-[#0047B3]/50'
                          }`}
                        >
                          <div className="aspect-square w-full overflow-hidden rounded-lg bg-white">
                            <ProductImage
                              src={item.image}
                              alt={item.name}
                              title={item.name}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <span
                            className={`mt-1.5 w-full truncate text-center text-[10px] font-semibold ${
                              active ? 'text-[#0047B3]' : 'text-slate-600'
                            }`}
                          >
                            {item.category}
                          </span>
                        </Link>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => scrollBench('right')}
                    aria-label="Scroll studio bench right"
                    className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:border-[#0047B3] hover:text-[#0047B3] sm:flex"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT 5 COLUMNS: Stacked Floating Cards ("Studio Parameters" + "You are configuring") */}
            <div className="flex flex-col gap-5 lg:col-span-5">
              {/* Top Floating Card: Key Parameters (Matching "Your parameters" card in Reference) */}
              <div className="rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#021B4D]">
                    Product Specifications
                  </h2>
                  {product.reviewCount > 0 && product.rating > 0 && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-[#FFC20E] text-[#FFC20E]" />
                      {product.rating.toFixed(1)} ({product.reviewCount})
                    </span>
                  )}
                </div>

                {/* 2-Column Pill Spec Cells */}
                <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
                  {product.specs.slice(0, 4).map((spec) => (
                    <div
                      key={spec.label}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate text-xs text-slate-500">
                        {spec.label}
                      </span>
                      <span className="max-w-[115px] shrink-0 truncate rounded-full bg-[#EEF2F7] px-3 py-1 font-mono text-[11px] font-semibold text-[#021B4D] tabular-nums">
                        {spec.value}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmedSpecs(true);
                    setStageMode((m) => (m === 'studio' ? 'blueprint' : 'studio'));
                  }}
                  className={`mt-5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-xs font-bold shadow-xs transition-colors ${
                    stageMode === 'blueprint'
                      ? 'border-[#021B4D] bg-[#021B4D] text-white hover:bg-[#00358A]'
                      : 'border-[#0047B3]/25 bg-[#E8F0FF] text-[#0047B3] hover:bg-[#0047B3] hover:text-white'
                  }`}
                >
                  {confirmedSpecs ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>
                        {stageMode === 'blueprint'
                          ? 'Specifications View — Switch to Photos'
                          : 'Specifications Ready — View Spec Sheet'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Layers className="h-4 w-4" />
                      <span>View Product Specifications</span>
                    </>
                  )}
                </button>
              </div>

              {/* Bottom Floating Card: Selected Build / Purchase Module (Matching "You are wearing") */}
              <div className="rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#021B4D]">
                    Your studio selection
                  </h2>
                  {hasDiscount ? (
                    <span className="font-mono text-xs font-semibold text-[#0047B3]">
                      Save {savingsPct}% vs {formatPrice(product.compareAtPrice, { compact: true })}
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-semibold text-[#0047B3]">
                      {formatPrice(50)} Flat Rate
                    </span>
                  )}
                </div>

                {/* Inner 2-Column Split: Vertical Stack Thumbnails Left + Configuration Right */}
                <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-12">
                  {/* Left Stack of 3 (Active Item + 2 Companion Pair Slots) */}
                  <div className="flex flex-row gap-2.5 sm:col-span-4 sm:flex-col">
                    {/* Active Product Box */}
                    <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl border-2 border-[#0047B3] bg-[#EEF4FF] sm:w-full">
                      <ProductImage
                        src={product.image}
                        alt={product.name}
                        title={product.name}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#0047B3] text-[10px] font-bold text-white">
                        ✓
                      </span>
                    </div>

                    {/* 2 Toggleable Companion $50 Pair Items */}
                    {companionSuggestions.map((comp) => {
                      const isPaired = pairedIds.includes(comp.id);
                      return (
                        <button
                          key={comp.id}
                          type="button"
                          onClick={() => toggleCompanionPair(comp.id)}
                          title={
                            isPaired
                              ? `Remove paired ${comp.name}`
                              : `Pair +${comp.name} ($50)`
                          }
                          className={`group relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl border transition-all sm:w-full ${
                            isPaired
                              ? 'border-2 border-[#0047B3] bg-[#EEF4FF]'
                              : 'border-slate-200 bg-slate-50 opacity-85 hover:border-[#0047B3]/60 hover:opacity-100'
                          }`}
                        >
                          <ProductImage
                            src={comp.image}
                            alt={comp.name}
                            title={comp.name}
                            className="h-full w-full object-cover"
                          />
                          <span
                            className={`absolute bottom-1 left-1 right-1 truncate rounded px-1 py-0.5 text-center font-mono text-[9px] font-bold ${
                              isPaired
                                ? 'bg-[#0047B3] text-white'
                                : 'bg-white/90 text-[#021B4D]'
                            }`}
                          >
                            {isPaired
                              ? `Paired +${formatPrice(50, { compact: true })}`
                              : `+ Pair ${formatPrice(50, { compact: true })}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Configuration Panel */}
                  <div className="flex flex-col justify-between sm:col-span-8">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h1 className="font-display text-lg font-bold leading-snug text-slate-950 text-balance">
                          {product.name}
                        </h1>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-xl font-bold text-[#0047B3] tabular-nums">
                            {formatPrice(product.price)}
                          </span>
                          {hasDiscount && (
                            <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                              {formatPrice(product.compareAtPrice)}
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">
                          Ref. {product.sku}
                        </span>
                      </div>

                      {product.tagline && (
                        <p className="mt-3 text-xs font-medium leading-relaxed text-slate-800">
                          {product.tagline}
                        </p>
                      )}

                      {product.description && product.description !== product.tagline && (
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">
                          {product.description}
                        </p>
                      )}

                      {(product.variants.length > 1 || (product.optionGroups?.length ?? 0) > 0) && (
                        <div className="mt-4">
                          <VariantSelector
                            product={product}
                            selectedVariantId={activeVariant.id}
                            onSelectVariant={setSelectedVariantId}
                          />
                        </div>
                      )}

                      {/* Circular Quantity Selectors (Mirroring XS / S / M / L / XL Circle Row) */}
                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900">
                            Quantity
                          </span>
                          <span className="font-mono text-[11px] font-medium text-[#0047B3]">
                            Free Shipping Included
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map((q) => {
                            const active = quantity === q;
                            return (
                              <button
                                key={q}
                                type="button"
                                onClick={() => setQuantity(q)}
                                aria-label={`Select quantity ${q}`}
                                className={`flex h-9 w-9 items-center justify-center rounded-full font-mono text-xs font-bold transition-colors tabular-nums ${
                                  active
                                    ? 'bg-[#021B4D] text-white shadow-xs'
                                    : 'border border-slate-200 bg-white text-slate-700 hover:border-[#0047B3] hover:text-[#0047B3]'
                                }`}
                              >
                                {q}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 3 Clean Accordion Rows (Materials, Why $50, Deliveries & Returns) */}
                      <div className="mt-5 divide-y divide-slate-200/80 border-y border-slate-200/80">
                        {[
                          {
                            key: 'materials' as const,
                            title: 'Materials, care and source',
                            content: product.careInstructions,
                          },
                          {
                            key: 'craft' as const,
                            title: `Why it costs ${formatPrice(50, { compact: true })} flat`,
                            content: product.craftStory,
                          },
                          {
                            key: 'delivery' as const,
                            title: 'Deliveries and returns',
                            content: `${product.shippingSummary}. Includes a 30-day home trial.`,
                          },
                        ].map((acc) => {
                          const isOpen = openAccordion === acc.key;
                          return (
                            <div key={acc.key}>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenAccordion(isOpen ? null : acc.key)
                                }
                                aria-expanded={isOpen}
                                className="flex w-full items-center justify-between py-2.5 text-left text-xs font-semibold text-slate-800 hover:text-[#0047B3]"
                              >
                                <span>{acc.title}</span>
                                <ChevronDown
                                  className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
                                    isOpen ? 'rotate-180 text-[#0047B3]' : ''
                                  }`}
                                />
                              </button>
                              <AnimatePresence initial={false}>
                                {isOpen && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2, ease: STUDIO_EASE }}
                                    className="overflow-hidden"
                                  >
                                    <p className="pb-3 text-xs leading-relaxed text-slate-600">
                                      {acc.content}
                                    </p>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Primary Pill CTA ("Add to bag (n)" in Theme Logo Royal Blue) */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleAddAllToBag}
                  className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#0047B3] px-6 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#00358A]"
                >
                  {addedFeedback ? (
                    <>
                      <Check className="h-4 w-4 text-[#FFC20E]" />
                      <span>Added to Bag</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4 text-[#FFC20E]" />
                      <span>
                        Add to Bag ({selectedUnitCount}) — {formatPrice(totalSelectedPrice)}
                      </span>
                    </>
                  )}
                </motion.button>

                <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                  <Truck className="h-3.5 w-3.5 text-[#0047B3]" />
                  <span>{product.shippingSummary} (0–1d handling, 5–7d transit)</span>
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
                  <div className="flex flex-col items-center gap-1 rounded-xl bg-[#F8FAFD] px-2 py-2">
                    <ShieldCheck className="h-4 w-4 text-[#0047B3]" />
                    <span className="text-[11px] font-semibold text-slate-800">Secure Checkout</span>
                  </div>
                  <div className="flex flex-col items-center gap-1 rounded-xl bg-[#F8FAFD] px-2 py-2">
                    <RotateCcw className="h-4 w-4 text-[#0047B3]" />
                    <span className="text-[11px] font-semibold text-slate-800">30-Day Returns</span>
                  </div>
                  <div className="flex flex-col items-center gap-1 rounded-xl bg-[#F8FAFD] px-2 py-2">
                    <Truck className="h-4 w-4 text-[#0047B3]" />
                    <span className="text-[11px] font-semibold text-slate-800">Free Shipping USA</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Below Studio Stage: Verified Collector Reviews & Related Objects */}
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-12 sm:px-6 lg:px-8 lg:pb-20">
        {product.reviews.length > 0 && (
          <section className="mb-14">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-950">
                  Verified Collector Reviews
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Rated{' '}
                  <span className="font-mono font-semibold text-slate-950 tabular-nums">
                    {product.rating.toFixed(1)}/5.0
                  </span>{' '}
                  across {product.reviewCount} verified deliveries.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              {product.reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-xl border border-slate-200 bg-white p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-[#FFC20E]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {rev.date}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-base font-semibold text-slate-950">
                    {rev.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {rev.comment}
                  </p>
                  <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span className="font-semibold text-slate-900">{rev.author}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{rev.role}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{rev.verifiedVariant}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Related Products Row */}
        {relatedProducts.length > 0 && (
          <section className="border-t border-slate-200 pt-12">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#0047B3]">
                  100% Free US Shipping · $50.00 Flat
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-slate-950">
                  More {formatPrice(50)} Products
                </h2>
              </div>
            <Link
              to="/shop"
              className="text-sm font-semibold text-[#0047B3] hover:underline whitespace-nowrap shrink-0"
            >
              View All
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {relatedProducts.map((rel, idx) => (
              <ProductCard key={rel.id} product={rel} index={idx} />
            ))}
          </div>
          </section>
        )}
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
              className="relative z-10 w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close full-screen preview"
                className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-lg bg-white/90 text-slate-800 shadow-sm hover:bg-white"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="aspect-[4/3] w-full bg-slate-100">
                <ProductImage
                  src={activeStageImage}
                  alt={product.imageAlt}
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

      {/* Compact Sticky Mobile Bottom Buy Bar (<= 15% mobile viewport cap) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-slate-950">
              {product.name}
            </p>
            <p className="font-mono text-xs font-semibold text-[#0047B3] tabular-nums">
              {formatPrice(totalSelectedPrice)} ({selectedUnitCount})
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddAllToBag}
            className="min-h-[42px] shrink-0 rounded-full bg-[#0047B3] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00358A] whitespace-nowrap"
          >
            Add to Bag — {formatPrice(totalSelectedPrice, { compact: true })}
          </button>
        </div>
      </div>
    </PageTransition>
  );
}
