import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Flame,
  Gift,
  Heart,
  Mail,
  Pause,
  Play,
  Quote,
  ShieldCheck,
  ShoppingCart,
  Star,
} from 'lucide-react';
import type { Product, ProductCategory } from '../data/products';
import { ProductImage } from '../components/ProductImage';
import { SeoHead } from '../components/SeoHead';
import { PageTransition, STUDIO_EASE } from '../components/MotionPrimitives';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';

interface ShowcaseTheme {
  radial: string;
  headline: string;
  poeticFooter: string;
}

const SLIDE_THEMES: Record<string, ShowcaseTheme> = {
  'fds-01': {
    radial: 'radial-gradient(circle at 52% 45%, #0066FF 0%, #033B9E 48%, #021847 100%)',
    headline: 'Stand out\nWithout trying',
    poeticFooter: 'Precision,\ncrafted for $50',
  },
  'fds-02': {
    radial: 'radial-gradient(circle at 52% 45%, #0B5ED7 0%, #052E7A 48%, #021338 100%)',
    headline: 'Pure sound\nZero noise',
    poeticFooter: 'Silence,\nengineered flat',
  },
  'fds-03': {
    radial: 'radial-gradient(circle at 52% 45%, #1D4ED8 0%, #07338C 48%, #021742 100%)',
    headline: 'Warm amber\nLasting presence',
    poeticFooter: 'Confidence,\nbottled in glass',
  },
  'fds-04': {
    radial: 'radial-gradient(circle at 52% 45%, #0284C7 0%, #034296 48%, #021B4D 100%)',
    headline: 'Morning ritual\nFired in stone',
    poeticFooter: 'Warmth,\npoured slowly',
  },
  'fds-05': {
    radial: 'radial-gradient(circle at 52% 45%, #2563EB 0%, #04368A 48%, #021640 100%)',
    headline: 'Built to carry\nEvery mile',
    poeticFooter: 'Heritage,\nstitched to last',
  },
  'fds-06': {
    radial: 'radial-gradient(circle at 52% 45%, #0070F3 0%, #043B96 48%, #01194A 100%)',
    headline: 'Sculpted glow\nWithout cords',
    poeticFooter: 'Atmosphere,\nshaped in brass',
  },
};

const productArcVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 220 : -200,
    y: direction >= 0 ? 190 : -190,
    scale: 0.44,
    opacity: 0,
    rotate: direction >= 0 ? 8 : -7,
  }),
  center: {
    x: 0,
    y: 0,
    scale: 1,
    opacity: 1,
    rotate: 0,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -200 : 220,
    y: direction >= 0 ? -190 : 190,
    scale: 0.44,
    opacity: 0,
    rotate: direction >= 0 ? -7 : 8,
  }),
};

const WHY_CHOOSE_FEATURES = [
  {
    num: '01',
    id: 'flat-pricing',
    title: 'Fair flat pricing',
    description:
      'Every timepiece, audio piece, and leather essential ships at one honest $50 price with zero hidden markups.',
    to: '/shop',
  },
  {
    num: '02',
    id: 'fast-delivery',
    title: 'Fast studio dispatch',
    description:
      'Orders leave our studio within 24 hours, with complimentary express delivery unlocked on any two items.',
    to: '/shop',
  },
  {
    num: '03',
    id: 'quality-products',
    title: '100% quality craft',
    description:
      'Built from 316L stainless steel, full-grain leather, and French fragrance oils backed by a 24-month warranty.',
    to: '/about',
  },
  {
    num: '04',
    id: 'easy-returns',
    title: 'Friendly returns',
    description:
      'Try every piece at home for 30 days with prepaid return labels and effortless exchanges whenever needed.',
    to: '/contact',
  },
  {
    num: '05',
    id: 'secure-checkout',
    title: 'Great experience',
    description:
      'Protected multi-currency checkout supporting cards and cash on delivery with dedicated collector support.',
    to: '/contact',
  },
];

interface SeasonalProductCardData {
  key: string;
  product: Product;
  variantId: string;
  titleOverride?: string;
  editionLabel: string;
  badgeText: string;
}

// Builds a 10-item grid (Top Row = 5 items, Bottom Row = 5 items) for any category safely
function buildSeasonalGridForCategory(
  catalogProducts: Product[],
  catId: ProductCategory,
  season: 'christmas' | 'newyear'
): SeasonalProductCardData[] {
  if (catalogProducts.length === 0) return [];
  const primary = catalogProducts.find((p) => p.category === catId) ?? catalogProducts[0];
  const othersPool = catalogProducts.filter((p) => p.category !== catId);
  const pickOther = (idx: number) =>
    othersPool.length > 0
      ? othersPool[idx % othersPool.length]
      : catalogProducts[idx % catalogProducts.length];
  const o0 = pickOther(0);
  const o1 = pickOther(1);
  const o2 = pickOther(2);
  const o3 = pickOther(3);
  const o4 = pickOther(4);
  const vId = (p: Product, idx = 0) =>
    (p.variants[idx] ?? p.variants[0])?.id ?? 'default';
  const vName = (p: Product, idx = 0) =>
    (p.variants[idx] ?? p.variants[0])?.name ?? 'Studio Standard';
  const primaryVariants = primary.variants;

  if (season === 'christmas') {
    const row1: SeasonalProductCardData[] = [
      {
        key: `xmas-${catId}-r1-1`,
        product: primary,
        variantId: vId(primary, 0),
        editionLabel: vName(primary, 0),
        badgeText: 'Holiday Pick',
      },
      {
        key: `xmas-${catId}-r1-2`,
        product: primary,
        variantId: vId(primary, 1),
        titleOverride: `${primary.name} · Gift Edition`,
        editionLabel: vName(primary, 1),
        badgeText: 'Gift Boxed',
      },
      {
        key: `xmas-${catId}-r1-3`,
        product: primary,
        variantId: vId(primary, 2),
        titleOverride: `${primary.name} · Winter Studio`,
        editionLabel: `${primary.formatLabel} Reserve`,
        badgeText: 'Limited Run',
      },
      {
        key: `xmas-${catId}-r1-4`,
        product: o0,
        variantId: vId(o0, 0),
        editionLabel: `${o0.category} Companion`,
        badgeText: 'Pair Ready',
      },
      {
        key: `xmas-${catId}-r1-5`,
        product: o1,
        variantId: vId(o1, 0),
        editionLabel: `${o1.category} Companion`,
        badgeText: 'Festive Drop',
      },
    ];

    const row2: SeasonalProductCardData[] = [
      {
        key: `xmas-${catId}-r2-1`,
        product: o2,
        variantId: vId(o2, 0),
        editionLabel: vName(o2, 0),
        badgeText: 'Holiday Pick',
      },
      {
        key: `xmas-${catId}-r2-2`,
        product: o3,
        variantId: vId(o3, 0),
        editionLabel: vName(o3, 0),
        badgeText: 'Bestseller',
      },
      {
        key: `xmas-${catId}-r2-3`,
        product: o4,
        variantId: vId(o4, 0),
        editionLabel: vName(o4, 0),
        badgeText: 'Gift Ready',
      },
      {
        key: `xmas-${catId}-r2-4`,
        product: o0,
        variantId: vId(o0, 1),
        titleOverride: `${o0.name} · Special`,
        editionLabel: vName(o0, 1),
        badgeText: 'Studio Craft',
      },
      {
        key: `xmas-${catId}-r2-5`,
        product: o4,
        variantId: vId(o4, 1),
        titleOverride: `${o4.name} · Winter`,
        editionLabel: vName(o4, 1),
        badgeText: 'Holiday Edit',
      },
    ];

    return [...row1, ...row2];
  }

  // Happy New Year 2027 curation
  const row1: SeasonalProductCardData[] = [
    {
      key: `ny27-${catId}-r1-1`,
      product: primary,
      variantId: vId(primary, 1),
      titleOverride: `${primary.name} · 2027`,
      editionLabel: vName(primary, 1),
      badgeText: '2027 Drop',
    },
    {
      key: `ny27-${catId}-r1-2`,
      product: primary,
      variantId: vId(primary, 0),
      editionLabel: vName(primary, 0),
      badgeText: 'New Year',
    },
    {
      key: `ny27-${catId}-r1-3`,
      product: primary,
      variantId: vId(primary, 2),
      titleOverride: `${primary.name} · Signature`,
      editionLabel: `${primary.formatLabel} Edition`,
      badgeText: 'Reserve',
    },
    {
      key: `ny27-${catId}-r1-4`,
      product: o4,
      variantId: vId(o4, 0),
      editionLabel: `${o4.category} Pairing`,
      badgeText: '2027 Edit',
    },
    {
      key: `ny27-${catId}-r1-5`,
      product: o3,
      variantId: vId(o3, 0),
      editionLabel: `${o3.category} Pairing`,
      badgeText: 'Fresh Release',
    },
  ];

  const row2: SeasonalProductCardData[] = [
    {
      key: `ny27-${catId}-r2-1`,
      product: o1,
      variantId: vId(o1, 1),
      editionLabel: vName(o1, 1),
      badgeText: '2027 Drop',
    },
    {
      key: `ny27-${catId}-r2-2`,
      product: o2,
      variantId: vId(o2, 1),
      editionLabel: vName(o2, 1),
      badgeText: 'Limited',
    },
    {
      key: `ny27-${catId}-r2-3`,
      product: o0,
      variantId: vId(o0, 0),
      editionLabel: vName(o0, 0),
      badgeText: 'Bestseller',
    },
    {
      key: `ny27-${catId}-r2-4`,
      product: o3,
      variantId: vId(o3, 1),
      titleOverride: `${o3.name} · 2027`,
      editionLabel: vName(o3, 1),
      badgeText: 'Studio Pick',
    },
    {
      key: `ny27-${catId}-r2-5`,
      product: o1,
      variantId: vId(o1, 0),
      titleOverride: `${o1.name} · Reserve`,
      editionLabel: vName(o1, 0),
      badgeText: 'Top Gift',
    },
  ];

  return [...row1, ...row2];
}

type SplitTrendingTab = 'All' | 'Top Value' | 'Gift Ready';

interface ArrivalSlot {
  slotKey: string;
  product: Product;
  variantId: string;
  editionLabel: string;
}

const ABOUT_PILLARS = [
  {
    id: 'materials',
    tab: 'Flagship Materials',
    headline: '316L steel, full-grain cowhide & 22% French parfum oils.',
    body: 'Instead of cutting corners to hit a price point, we specify the exact same hardware and raw materials found in $150–$180 retail objects—sapphire-coated crystal, 40mm beryllium drivers, and vitrified stoneware.',
    statLeftLabel: 'Typical Luxury Retail',
    statLeftValue: '$165.00',
    statRightLabel: 'Fifty Dollar Standard',
    statRightValue: '$50.00',
  },
  {
    id: 'foundry',
    tab: 'Foundry Direct',
    headline: 'Partnering straight with independent workshops & studios.',
    body: 'Traditional retail adds 3.5x markups across wholesalers, flagship leases, and licensing fees. By shipping direct from our partner foundries in focused batch runs, every release stays fixed at $50 flat.',
    statLeftLabel: 'Distributor Layers',
    statLeftValue: '0 Tiers',
    statRightLabel: 'Warranty Coverage',
    statRightValue: '24 Months',
  },
  {
    id: 'discipline',
    tab: 'One Flat Price',
    headline: 'Curated studio categories. Zero seasonal price games.',
    body: 'Whether you are picking up a watch, ANC wireless headphones, eau de parfum, pour-over stoneware, a crossbody sling, or a cordless brass lamp—the price is always clear: $50.00.',
    statLeftLabel: 'Studio Transparency',
    statLeftValue: 'Direct',
    statRightLabel: 'Free Express Unlock',
    statRightValue: '$100 (2+)',
  },
];

const SOCIAL_CHANNELS = [
  {
    id: 'instagram',
    name: 'Instagram',
    handle: '@fiftydollarshop',
    tagline: 'Daily studio flatlays, wrist checks & unboxing reels.',
    followers: '48.2K Followers',
    href: 'https://www.instagram.com',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    handle: 'Fifty Dollar Shop',
    tagline: 'Collector community updates, drop alerts & Q&A.',
    followers: '31.5K Members',
    href: 'https://www.facebook.com',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    handle: '@fiftydollarshop',
    tagline: '60-second durability tests, ANC demos & $50 pairings.',
    followers: '86.4K Followers',
    href: 'https://www.tiktok.com',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    handle: 'Fifty Dollar Studio',
    tagline: 'In-depth hardware teardowns & seasonal lookbooks.',
    followers: '24.9K Subscribers',
    href: 'https://www.youtube.com',
  },
];

export function HomePage() {
  const { addToCart, openQuickView, toggleSaved, isSaved, formatPrice } = useCart();
  const { products, categories } = useStore();

  const seasonalCategories = useMemo(() => categories.slice(0, 5), [categories]);

  const homeReviews = useMemo(
    () =>
      products.flatMap((prod) =>
        prod.reviews.map((rev) => ({
          ...rev,
          productName: prod.name,
          productSlug: prod.slug,
          category: prod.category,
        }))
      ),
    [products]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState(
    () => products[0]?.variants[0]?.id ?? 'default'
  );
  const [justAdded, setJustAdded] = useState(false);
  const [activeWhyIndex, setActiveWhyIndex] = useState(1);

  // Merry Christmas Products Section State
  const [activeChristmasCat, setActiveChristmasCat] = useState<ProductCategory>(
    () => categories[0]?.id ?? 'Timepieces'
  );

  // Happy New Year 2027 Section State
  const [activeNewYearCat, setActiveNewYearCat] = useState<ProductCategory>(
    () => categories[1]?.id ?? categories[0]?.id ?? 'Audio'
  );

  const [seasonalAddedKey, setSeasonalAddedKey] = useState<string | null>(null);

  // Trending Products Section State
  const [trendingTab, setTrendingTab] = useState<SplitTrendingTab>('All');
  const [trendingVariants, setTrendingVariants] = useState<Record<string, string>>({});
  const [trendingAddedId, setTrendingAddedId] = useState<string | null>(null);

  // New Arrivals 2-row smooth marquee state
  const [arrivalsPaused, setArrivalsPaused] = useState(false);
  const [arrivalAddedKey, setArrivalAddedKey] = useState<string | null>(null);

  // About, Customer Reviews & Newsletter Section States
  const [activeAboutTab, setActiveAboutTab] = useState(ABOUT_PILLARS[0].id);
  const [reviewPage, setReviewPage] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  // Keep indices and category tabs synced if products/categories are edited or deleted in Admin
  useEffect(() => {
    if (products.length > 0 && activeIndex >= products.length) {
      setActiveIndex(0);
    }
  }, [products.length, activeIndex]);

  useEffect(() => {
    if (seasonalCategories.length === 0) return;
    if (!seasonalCategories.some((c) => c.id === activeChristmasCat)) {
      setActiveChristmasCat(seasonalCategories[0].id);
    }
    if (!seasonalCategories.some((c) => c.id === activeNewYearCat)) {
      setActiveNewYearCat((seasonalCategories[1] ?? seasonalCategories[0]).id);
    }
  }, [seasonalCategories, activeChristmasCat, activeNewYearCat]);

  // Featured Collection 5-Card Spotlight Carousel State
  const [spotlightCursor, setSpotlightCursor] = useState(1);
  const [spotlightVariants, setSpotlightVariants] = useState<Record<string, string>>({});
  const [spotlightAddedId, setSpotlightAddedId] = useState<string | null>(null);
  const [carouselTier, setCarouselTier] = useState<'desktop' | 'tablet' | 'mobile'>(() => {
    if (typeof window === 'undefined') return 'desktop';
    if (window.innerWidth >= 1200) return 'desktop';
    if (window.innerWidth >= 768) return 'tablet';
    return 'mobile';
  });

  useEffect(() => {
    const updateTier = () => {
      if (window.innerWidth >= 1200) setCarouselTier('desktop');
      else if (window.innerWidth >= 768) setCarouselTier('tablet');
      else setCarouselTier('mobile');
    };
    window.addEventListener('resize', updateTier);
    return () => window.removeEventListener('resize', updateTier);
  }, []);

  const safeProdLen = Math.max(1, products.length);
  const normalizedSpotlightIdx =
    ((spotlightCursor % safeProdLen) + safeProdLen) % safeProdLen;

  const stepSpotlight = useCallback((delta: number) => {
    setSpotlightCursor((prev) => prev + delta);
  }, []);

  const jumpSpotlightToProduct = useCallback(
    (targetIdx: number) => {
      const len = products.length;
      if (len === 0) return;
      const currentNorm = ((spotlightCursor % len) + len) % len;
      let diff = targetIdx - currentNorm;
      if (diff > len / 2) diff -= len;
      if (diff < -len / 2) diff += len;
      if (diff !== 0) setSpotlightCursor((prev) => prev + diff);
    },
    [spotlightCursor, products.length]
  );

  const handleSpotlightAdd = (item: Product) => {
    const vid = spotlightVariants[item.id] ?? item.variants[0]?.id ?? 'default';
    addToCart(item, vid, 1, true);
    setSpotlightAddedId(item.id);
    window.setTimeout(
      () => setSpotlightAddedId((cur) => (cur === item.id ? null : cur)),
      1400
    );
  };

  const product = products[activeIndex] ?? products[0];
  const nextIndex = products.length > 0 ? (activeIndex + 1) % products.length : 0;
  const nextProduct = products[nextIndex] ?? product;
  const theme = (product && SLIDE_THEMES[product.id]) ?? SLIDE_THEMES['fds-01'];

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id ?? 'default');
      setJustAdded(false);
    }
  }, [product]);

  const goNext = useCallback(() => {
    if (products.length <= 1) return;
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % products.length);
  }, [products.length]);

  const goPrev = useCallback(() => {
    if (products.length <= 1) return;
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + products.length) % products.length);
  }, [products.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev]);

  const activeVariant =
    product?.variants.find((v) => v.id === selectedVariantId) ??
    product?.variants[0] ?? {
      id: 'default',
      name: 'Studio Standard',
      swatchHex: '#0047B3',
      image: product?.image ?? '',
    };

  const newArrivalsRow1 = useMemo<ArrivalSlot[]>(() => {
    if (products.length === 0) return [];
    return [0, 1, 2, 3, 4].map((idx) => {
      const p = products[idx % products.length];
      const v = p.variants[0] ?? { id: 'default', name: 'Studio Standard' };
      return {
        slotKey: `r1-${idx}-${p.id}`,
        product: p,
        variantId: v.id,
        editionLabel: `${p.category} · ${v.name.split('/')[0].trim()}`,
      };
    });
  }, [products]);

  const newArrivalsRow2 = useMemo<ArrivalSlot[]>(() => {
    if (products.length === 0) return [];
    const order = [5, 1, 0, 4, 3];
    return order.map((pIdx, slotIdx) => {
      const p = products[pIdx % products.length];
      const v = p.variants[slotIdx === 0 ? 0 : 1] ?? p.variants[0] ?? { id: 'default', name: 'Studio Edition' };
      return {
        slotKey: `r2-${slotIdx}-${p.id}`,
        product: p,
        variantId: v.id,
        editionLabel: v.name.split('/')[0].trim(),
      };
    });
  }, [products]);

  const christmasGridItems = useMemo(
    () => buildSeasonalGridForCategory(products, activeChristmasCat, 'christmas'),
    [products, activeChristmasCat]
  );

  const newYearGridItems = useMemo(
    () => buildSeasonalGridForCategory(products, activeNewYearCat, 'newyear'),
    [products, activeNewYearCat]
  );

  const splitTrendingItems = useMemo(() => {
    if (products.length === 0) return [];
    if (trendingTab === 'Top Value') {
      return [...products]
        .sort((a, b) => b.compareAtPrice - a.compareAtPrice)
        .slice(0, 4);
    }
    if (trendingTab === 'Gift Ready') {
      const tagged = products.filter((p) => p.tags.includes('Gift Ready'));
      return (tagged.length > 0 ? tagged : products).slice(0, 4);
    }
    const base = [products[1], products[2], products[3], products[4]].filter(Boolean);
    return base.length >= 4 ? base : products.slice(0, 4);
  }, [trendingTab, products]);

  const handleHeroAdd = () => {
    if (!product) return;
    addToCart(product, activeVariant.id, 1, true);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const handleSeasonalAdd = (card: SeasonalProductCardData) => {
    addToCart(card.product, card.variantId, 1, false);
    setSeasonalAddedKey(card.key);
    window.setTimeout(
      () => setSeasonalAddedKey((cur) => (cur === card.key ? null : cur)),
      1300
    );
  };

  const handleTrendingCardAdd = (item: Product) => {
    const vid = trendingVariants[item.id] ?? item.variants[0]?.id ?? 'default';
    addToCart(item, vid, 1, false);
    setTrendingAddedId(item.id);
    window.setTimeout(
      () => setTrendingAddedId((cur) => (cur === item.id ? null : cur)),
      1300
    );
  };

  const handleArrivalAdd = (slotKey: string, item: Product, variantId: string) => {
    addToCart(item, variantId, 1, false);
    setArrivalAddedKey(slotKey);
    window.setTimeout(
      () => setArrivalAddedKey((cur) => (cur === slotKey ? null : cur)),
      1300
    );
  };

  const handleNewsletterSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSubscribed(true);
    setNewsletterEmail('');
  };

  const totalReviewPages = Math.max(1, Math.ceil(homeReviews.length / 3));
  const safeReviewPage = reviewPage % totalReviewPages;
  const visibleReviews = homeReviews.slice(safeReviewPage * 3, safeReviewPage * 3 + 3);
  const currentAboutPillar =
    ABOUT_PILLARS.find((p) => p.id === activeAboutTab) ?? ABOUT_PILLARS[0];

  const homeStructuredData = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Fifty Dollar Shop Flagship Collection',
      itemListElement: products.map((p, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${window.location.origin}/product/${p.slug}`,
        name: p.name,
      })),
    }),
    [products]
  );

  const renderSeasonalCard = (card: SeasonalProductCardData, idx: number) => {
    const item = card.product;
    const variant =
      item.variants.find((v) => v.id === card.variantId) ?? item.variants[0];
    const saved = isSaved(item.id);
    const isAdded = seasonalAddedKey === card.key;

    return (
      <motion.article
        key={card.key}
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, delay: idx * 0.03, ease: STUDIO_EASE }}
        whileHover={{ y: -4 }}
        className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition-all duration-200 hover:border-[#0047B3]/40 hover:shadow-md"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F4F9]">
          <Link to={`/product/${item.slug}`} className="block h-full w-full">
            <ProductImage
              src={item.image}
              alt={item.imageAlt}
              title={card.titleOverride ?? item.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </Link>

          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#021B4D]/90 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FFC20E] backdrop-blur-xs">
            <span
              className="h-2 w-2 rounded-full border border-white/40"
              style={{ backgroundColor: variant.swatchHex }}
            />
            {card.badgeText}
          </span>

          <div className="absolute right-2 top-2 flex flex-col gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
            <button
              type="button"
              onClick={() => openQuickView(item)}
              aria-label={`Quick view ${item.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-xs hover:text-[#0047B3]"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleSaved(item)}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              className={`flex h-7 w-7 items-center justify-center rounded-full bg-white/95 shadow-xs ${
                saved ? 'text-red-600' : 'text-slate-700 hover:text-red-600'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between p-3.5">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0052CC]">
              {item.category}
            </span>
            <h3 className="mt-0.5 line-clamp-1 font-display text-sm font-bold text-slate-950">
              <Link to={`/product/${item.slug}`} className="hover:text-[#0047B3]">
                {card.titleOverride ?? item.name}
              </Link>
            </h3>
            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
              {card.editionLabel}
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-sm font-bold text-[#0047B3] tabular-nums">
                {formatPrice(item.price)}
              </span>
              <span className="font-mono text-[10px] text-slate-400 line-through tabular-nums">
                {formatPrice(item.compareAtPrice)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-medium text-slate-600 tabular-nums">
                <Star className="h-3 w-3 fill-[#FFC20E] text-[#FFC20E]" />
                {item.rating.toFixed(1)}
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => handleSeasonalAdd(card)}
                aria-label={`Add ${item.name} to bag`}
                className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
                  isAdded
                    ? 'border-[#0047B3] bg-[#0047B3] text-[#FFC20E]'
                    : 'border-slate-200 bg-white text-[#0047B3] hover:border-[#0047B3] hover:bg-[#0047B3] hover:text-white'
                }`}
              >
                {isAdded ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <ShoppingCart className="h-3.5 w-3.5" />
                )}
              </motion.button>
            </div>
          </div>
        </div>
      </motion.article>
    );
  };

  return (
    <PageTransition>
      <SeoHead
        title="Fifty Dollar Shop – Curated Design Objects at $50"
        description="Shop curated watches, wireless audio, fragrances, lighting, leather carry, and stoneware—crafted to flagship standards and priced strictly at $50."
        keywords={[
          'Fifty Dollar Shop',
          'curated $50 store',
          'minimalist watch $50',
          'wireless headphones $50',
          'everyday luxury gifts',
        ]}
        canonicalPath="/"
        structuredData={homeStructuredData}
      />

      {/* Section 1: Kinetic Full-Bleed Hero Stage (Directly beneath fixed glass 2-tier header) */}
      <section className="relative min-h-[640px] w-full overflow-hidden bg-slate-950 pt-28 text-white lg:min-h-[700px] lg:pt-32">
        {!product ? (
          <div className="relative z-10 mx-auto flex min-h-[520px] max-w-3xl flex-col items-center justify-center px-4 text-center">
            <h1 className="font-display text-3xl font-bold sm:text-4xl">
              Studio Catalog Ready
            </h1>
            <p className="mt-3 text-sm text-blue-100/80">
              No active products in the storefront catalog right now. Add or restore products inside the Admin Studio.
            </p>
            <Link
              to="/admin"
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FFC20E] px-6 py-2.5 text-sm font-bold text-[#021B4D]"
            >
              Open Admin Console
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
        {/* Smoothly Morphing Radial Gradient Background Layers */}
        <AnimatePresence initial={false}>
          <motion.div
            key={`hero-bg-${product.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: STUDIO_EASE }}
            style={{ background: theme.radial }}
            className="pointer-events-none absolute inset-0"
          />
        </AnimatePresence>

        {/* Subtle Vignette for Crisp Contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.34)_100%)]"
        />

        <div className="relative z-10 mx-auto flex min-h-[560px] max-w-7xl flex-col justify-between px-4 py-8 sm:px-6 lg:min-h-[600px] lg:px-8 lg:py-10">
          {/* Main 3-Column Kinetic Stage */}
          <div className="my-auto grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
            {/* Left Column: Prev/Next Arrows, Editorial Display Headline, Description, CTA */}
            <div className="order-2 flex flex-col items-start lg:order-1 lg:col-span-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous object"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-white/5 text-white transition-colors hover:border-white hover:bg-white/15"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next object"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-white/5 text-white transition-colors hover:border-white hover:bg-white/15"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <span className="ml-2 font-mono text-xs text-white/70 tabular-nums">
                  {String(activeIndex + 1).padStart(2, '0')} / {String(products.length).padStart(2, '0')}
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`left-${product.id}`}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35, ease: STUDIO_EASE }}
                  className="mt-6"
                >
                  <h1 className="whitespace-pre-line font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl">
                    {theme.headline}
                  </h1>

                  <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/85">
                    {product.description}
                  </p>
                </motion.div>
              </AnimatePresence>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={handleHeroAdd}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-bold text-[#021B4D] shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-blue-50 whitespace-nowrap"
                >
                  {justAdded ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-700" />
                      <span>Added to Bag</span>
                    </>
                  ) : (
                    <>
                      <span>Get the look</span>
                      <ArrowRight className="h-4 w-4 text-[#0052CC]" />
                    </>
                  )}
                </motion.button>

                <Link
                  to={`/product/${product.slug}`}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-white/35 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
                >
                  Inspect Object
                </Link>
              </div>
            </div>

            {/* Center Stage: Arc-Transitioning Floating Product */}
            <div className="order-1 flex flex-col items-center justify-center lg:order-2 lg:col-span-5">
              <div className="relative flex h-[270px] w-full max-w-[390px] items-center justify-center sm:h-[340px]">
                <AnimatePresence mode="popLayout" custom={direction}>
                  <motion.div
                    key={product.id}
                    custom={direction}
                    variants={productArcVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.65, ease: STUDIO_EASE }}
                    className="relative flex w-full flex-col items-center"
                  >
                    <motion.div
                      animate={{ y: [0, -9, 0] }}
                      transition={{
                        duration: 4.6,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="w-full"
                    >
                      <Link
                        to={`/product/${product.slug}`}
                        className="block aspect-[4/3] w-full overflow-hidden rounded-3xl border border-white/20 bg-white/10 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.65)]"
                      >
                        <ProductImage
                          src={product.image}
                          alt={product.imageAlt}
                          title={product.name}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                    </motion.div>

                    {/* Breathing Ground Shadow */}
                    <motion.div
                      aria-hidden="true"
                      animate={{ scale: [1, 0.9, 1], opacity: [0.5, 0.32, 0.5] }}
                      transition={{
                        duration: 4.6,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="mt-5 h-4 w-3/5 rounded-full bg-black/60 blur-md"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              <AnimatePresence mode="wait">
                <motion.p
                  key={`poetic-${product.id}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3 }}
                  className="mt-3 whitespace-pre-line text-center font-display text-sm font-medium tracking-wide text-white/90 sm:text-base"
                >
                  {theme.poeticFooter}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Right Column: Bold $50 Price, Struck Retail, Finish Swatches, Next Preview */}
            <div className="order-3 flex flex-col items-start justify-between lg:col-span-3 lg:items-end lg:text-right">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-white/75">
                  {product.name}
                </p>
                <div className="mt-2 flex items-baseline gap-3 lg:justify-end">
                  <span className="font-mono text-4xl font-bold tracking-tight text-white tabular-nums sm:text-5xl">
                    {formatPrice(product.price, { compact: true })}
                  </span>
                  <span className="font-mono text-2xl text-white/50 line-through tabular-nums">
                    {formatPrice(product.compareAtPrice, { compact: true })}
                  </span>
                </div>

                {/* Circular Finish Selector */}
                <div className="mt-6">
                  <p className="text-xs font-medium text-white/80">
                    Choose your finish:
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2.5 lg:justify-end">
                    {product.variants.map((variant) => {
                      const active = variant.id === activeVariant.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariantId(variant.id)}
                          title={variant.name}
                          aria-label={`Select ${variant.name}`}
                          className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all ${
                            active
                              ? 'scale-110 border-white bg-white shadow-lg'
                              : 'border-white/35 bg-white/10 hover:border-white hover:bg-white/20'
                          }`}
                        >
                          <span
                            className="h-5 w-5 rounded-full border border-black/15"
                            style={{ backgroundColor: variant.swatchHex }}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2.5 text-xs text-white/75">{activeVariant.name}</p>
                </div>
              </div>

              {/* Bottom-Right Next-Up Interactive Preview */}
              <button
                type="button"
                onClick={goNext}
                aria-label={`Next object: ${nextProduct.name}`}
                className="group mt-7 flex items-center gap-3 rounded-2xl border border-white/15 bg-black/25 p-2.5 text-left backdrop-blur-md transition-all hover:border-white/35 hover:bg-black/35 lg:mt-10"
              >
                <div className="h-14 w-18 shrink-0 overflow-hidden rounded-xl bg-white/10">
                  <ProductImage
                    src={nextProduct.image}
                    alt={nextProduct.name}
                    title={nextProduct.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 pr-1">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFC20E]">
                    Next Up →
                  </span>
                  <span className="block max-w-[130px] truncate font-display text-xs font-semibold text-white">
                    {nextProduct.name}
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Bottom Hero Navigation Dots */}
          <div className="mt-8 flex items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-white/70">
            <span className="hidden sm:inline">
              {product.category} · {formatPrice(product.price)} Flat Standard
            </span>
            <div className="mx-auto flex items-center gap-2 sm:mx-0">
              {products.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setDirection(idx > activeIndex ? 1 : -1);
                    setActiveIndex(idx);
                  }}
                  aria-label={`Jump to ${item.name}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === activeIndex
                      ? 'w-7 bg-white'
                      : 'w-2 bg-white/35 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>
            <Link
              to="/shop"
              className="hidden font-semibold text-white hover:underline sm:inline"
            >
              Browse All {products.length} →
            </Link>
          </div>
        </div>
          </>
        )}
      </section>

      {/* Section 2B: New Arrivals — 2 Smooth-Scrolling Rows (5 Products Per Row) */}
      <section className="border-b border-slate-200/70 bg-[#F6F8FC] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#0047B3]">
                Fresh Studio Drop · $50 Flat
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                New Arrivals
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Two smooth-scrolling rows featuring 5 curated releases per row. Hover any card to pause.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setArrivalsPaused((prev) => !prev)}
                aria-pressed={arrivalsPaused}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-[#021B4D] shadow-2xs transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
              >
                {arrivalsPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current text-[#0047B3]" />
                    <span>Resume Scroll</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[#0047B3]" />
                    <span>Pause Scroll</span>
                  </>
                )}
              </button>

              <Link
                to="/shop"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052CC] transition-colors hover:text-[#00358A] sm:text-sm whitespace-nowrap"
              >
                <span>Shop New Arrivals</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-7 space-y-5">
            {[
              { rowId: 'row-1', items: newArrivalsRow1, animClass: 'animate-marquee-left' },
              { rowId: 'row-2', items: newArrivalsRow2, animClass: 'animate-marquee-right' },
            ].map((row) => (
              <div
                key={row.rowId}
                className="marquee-wrapper relative overflow-hidden rounded-2xl py-1"
              >
                {/* Soft Edge Fade Masks */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#F6F8FC] to-transparent sm:w-12"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#F6F8FC] to-transparent sm:w-12"
                />

                <div
                  className={`marquee-track flex w-max ${row.animClass} ${
                    arrivalsPaused ? 'marquee-paused' : ''
                  }`}
                >
                  {[0, 1].map((dupIndex) => (
                    <div
                      key={`${row.rowId}-loop-${dupIndex}`}
                      aria-hidden={dupIndex === 1}
                      className="flex shrink-0 gap-4 pr-4"
                    >
                      {row.items.map((slot) => {
                        const item = slot.product;
                        const variant =
                          item.variants.find((v) => v.id === slot.variantId) ?? item.variants[0];
                        const cardKey = `${slot.slotKey}-${dupIndex}`;
                        const isAdded = arrivalAddedKey === cardKey;
                        const saved = isSaved(item.id);

                        return (
                          <article
                            key={cardKey}
                            className="group flex w-[228px] shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:border-[#0047B3]/40 hover:shadow-md"
                          >
                            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F4F9]">
                              <Link
                                to={`/product/${item.slug}`}
                                tabIndex={dupIndex === 1 ? -1 : undefined}
                                className="block h-full w-full"
                              >
                                <ProductImage
                                  src={item.image}
                                  alt={item.imageAlt}
                                  title={item.name}
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                              </Link>

                              <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold text-[#021B4D] shadow-2xs backdrop-blur-xs">
                                <span
                                  className="h-2 w-2 rounded-full border border-black/15"
                                  style={{ backgroundColor: variant.swatchHex }}
                                />
                                {item.category}
                              </span>

                              <div className="absolute right-2 top-2 flex flex-col gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
                                <button
                                  type="button"
                                  tabIndex={dupIndex === 1 ? -1 : undefined}
                                  onClick={() => openQuickView(item)}
                                  aria-label={`Quick view ${item.name}`}
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-xs hover:text-[#0047B3]"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  tabIndex={dupIndex === 1 ? -1 : undefined}
                                  onClick={() => toggleSaved(item)}
                                  aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                                  className={`flex h-7 w-7 items-center justify-center rounded-full bg-white/95 shadow-xs ${
                                    saved ? 'text-red-600' : 'text-slate-700 hover:text-red-600'
                                  }`}
                                >
                                  <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-1 flex-col justify-between p-3.5">
                              <div>
                                <h3 className="line-clamp-1 font-display text-sm font-bold text-slate-950">
                                  <Link
                                    to={`/product/${item.slug}`}
                                    tabIndex={dupIndex === 1 ? -1 : undefined}
                                    className="hover:text-[#0047B3]"
                                  >
                                    {item.name}
                                  </Link>
                                </h3>
                                <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                                  {slot.editionLabel}
                                </p>
                              </div>

                              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                                <div className="flex items-baseline gap-1.5">
                                  <span className="font-mono text-sm font-bold text-[#0047B3] tabular-nums">
                                    {formatPrice(item.price)}
                                  </span>
                                  <span className="font-mono text-[10px] text-slate-400 line-through tabular-nums">
                                    {formatPrice(item.compareAtPrice)}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-medium text-slate-600 tabular-nums">
                                    <Star className="h-3 w-3 fill-[#FFC20E] text-[#FFC20E]" />
                                    {item.rating.toFixed(1)}
                                  </span>
                                  <button
                                    type="button"
                                    tabIndex={dupIndex === 1 ? -1 : undefined}
                                    onClick={() =>
                                      handleArrivalAdd(cardKey, item, variant.id)
                                    }
                                    aria-label={`Add ${item.name} (${slot.editionLabel}) to bag`}
                                    className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
                                      isAdded
                                        ? 'border-[#0047B3] bg-[#0047B3] text-[#FFC20E]'
                                        : 'border-slate-200 bg-white text-[#0047B3] hover:border-[#0047B3] hover:bg-[#0047B3] hover:text-white'
                                    }`}
                                  >
                                    {isAdded ? (
                                      <Check className="h-3.5 w-3.5" />
                                    ) : (
                                      <ShoppingCart className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Merry Christmas Products — 5 Categories × 2 Rows (5 Products Per Row Grid) */}
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header row + 5 Interactive Category Tabs directly below Title */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#0047B3]">
                  <Gift className="h-3.5 w-3.5 text-[#FFC20E]" />
                  <span>Holiday Gifting Collection · $50 Flat</span>
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  Merry Christmas Products
                </h2>
              </div>

              <Link
                to={`/shop?category=${encodeURIComponent(activeChristmasCat)}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052CC] transition-colors hover:text-[#00358A] sm:text-sm whitespace-nowrap"
              >
                <span>Shop {activeChristmasCat}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="flex flex-wrap items-center">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFD] p-1 shadow-2xs">
                {seasonalCategories.map((cat) => {
                  const active = activeChristmasCat === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveChristmasCat(cat.id)}
                      className={`relative rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active ? 'text-white' : 'text-slate-600 hover:text-[#0047B3]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="christmas-cat-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[#0047B3]"
                        />
                      )}
                      <span className="relative z-10">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Two Explicit 5-Product Grid Rows */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`xmas-${activeChristmasCat}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: STUDIO_EASE }}
              className="mt-8 space-y-5"
            >
              {/* Top Row: 5 Products */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {christmasGridItems
                  .slice(0, 5)
                  .map((card, idx) => renderSeasonalCard(card, idx))}
              </div>

              {/* Bottom Row: 5 Products */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {christmasGridItems
                  .slice(5, 10)
                  .map((card, idx) => renderSeasonalCard(card, idx + 5))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Section 4: Happy New Year 2027 — 5 Categories × 2 Rows (5 Products Per Row Grid) */}
      <section className="border-t border-slate-200/70 bg-[#F6F8FC] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header row + 5 Interactive Category Tabs directly below Title */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#0047B3]">
                  <CalendarDays className="h-3.5 w-3.5 text-[#FFC20E]" />
                  <span>2027 Studio Reserve · $50 Flat</span>
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  Happy New Year 2027
                </h2>
              </div>

              <Link
                to={`/shop?category=${encodeURIComponent(activeNewYearCat)}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052CC] transition-colors hover:text-[#00358A] sm:text-sm whitespace-nowrap"
              >
                <span>Shop {activeNewYearCat}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="flex flex-wrap items-center">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-2xs">
                {seasonalCategories.map((cat) => {
                  const active = activeNewYearCat === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveNewYearCat(cat.id)}
                      className={`relative rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active ? 'text-white' : 'text-slate-600 hover:text-[#0047B3]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="newyear-cat-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[#0047B3]"
                        />
                      )}
                      <span className="relative z-10">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`ny27-${activeNewYearCat}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: STUDIO_EASE }}
              className="mt-8 space-y-5"
            >
              {/* Top Row: 5 Products */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {newYearGridItems
                  .slice(0, 5)
                  .map((card, idx) => renderSeasonalCard(card, idx))}
              </div>

              {/* Bottom Row: 5 Products */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {newYearGridItems
                  .slice(5, 10)
                  .map((card, idx) => renderSeasonalCard(card, idx + 5))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Section 5: Featured Products Coverflow Carousel (Smooth Horizontal Scroll Navigation) */}
      <section className="relative overflow-hidden border-t border-b border-slate-200/70 bg-gradient-to-b from-[#FAF7F2] via-[#F7F3EB] to-[#FAF8F4] py-14 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.85)_0%,transparent_65%)]"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Centered Editorial Heading */}
          <div className="mx-auto max-w-xl text-center">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#0047B3]">
              Gift Edit
            </span>
            <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl lg:text-[42px]">
              Curated Gifts
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Explore our handpicked gift editions loved by collectors — every piece {formatPrice(50)} flat
            </p>
          </div>

          {/* 5-Card Stepped Coverflow Carousel Stage */}
          <div className="relative mt-10">
            {/* Floating Left Navigation Button */}
            <button
              type="button"
              onClick={() => stepSpotlight(-1)}
              aria-label="Scroll featured collection left"
              className="absolute left-1 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-800 shadow-[0_10px_28px_rgba(2,27,77,0.14)] transition-all duration-200 hover:scale-105 hover:border-[#0047B3] hover:bg-[#0047B3] hover:text-white sm:left-3"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            {/* Floating Right Navigation Button */}
            <button
              type="button"
              onClick={() => stepSpotlight(1)}
              aria-label="Scroll featured collection right"
              className="absolute right-1 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-800 shadow-[0_10px_28px_rgba(2,27,77,0.14)] transition-all duration-200 hover:scale-105 hover:border-[#0047B3] hover:bg-[#0047B3] hover:text-white sm:right-3"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            {/* Horizontal Sliding & Stepped Scale Stage (Supports Pan/Swipe) */}
            <motion.div
              onPanEnd={(_event, info) => {
                if (info.offset.x < -45) stepSpotlight(1);
                else if (info.offset.x > 45) stepSpotlight(-1);
              }}
              className="relative mx-auto flex h-[475px] w-full items-center justify-center overflow-hidden touch-pan-y sm:h-[510px]"
            >
              {products.length > 0 && [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
                const virtualSlot = spotlightCursor + offset;
                const prodIdx =
                  ((virtualSlot % products.length) + products.length) % products.length;
                const item = products[prodIdx];
                const isCenter = offset === 0;
                const absOffset = Math.abs(offset);

                const activeVariantId =
                  spotlightVariants[item.id] ?? item.variants[0]?.id ?? 'default';
                const isAdded = spotlightAddedId === item.id;
                const saved = isSaved(item.id);

                const stepMapDesktop = [0, 276, 502, 725];
                const stepMapTablet = [0, 250, 470, 680];
                const stepMapMobile = [0, 256, 480, 680];

                const stepX =
                  carouselTier === 'desktop'
                    ? (offset < 0 ? -1 : 1) * stepMapDesktop[absOffset]
                    : carouselTier === 'tablet'
                      ? (offset < 0 ? -1 : 1) * stepMapTablet[absOffset]
                      : (offset < 0 ? -1 : 1) * stepMapMobile[absOffset];

                const cardScale =
                  offset === 0 ? 1 : absOffset === 1 ? 0.91 : absOffset === 2 ? 0.83 : 0.74;

                const cardOpacity =
                  absOffset === 0
                    ? 1
                    : carouselTier === 'desktop'
                      ? absOffset <= 2
                        ? 1
                        : 0
                      : carouselTier === 'tablet'
                        ? absOffset <= 1
                          ? 1
                          : 0
                        : absOffset === 1
                          ? 0.42
                          : 0;

                const badgeLabel =
                  isCenter
                    ? 'Best Seller'
                    : offset === -1
                      ? 'Trending'
                      : offset === 1
                        ? 'Popular'
                        : 'New';

                return (
                  <motion.article
                    key={virtualSlot}
                    initial={false}
                    animate={{
                      x: stepX,
                      scale: cardScale,
                      opacity: cardOpacity,
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 290,
                      damping: 30,
                      mass: 0.9,
                    }}
                    style={{
                      zIndex: 30 - absOffset * 10,
                      pointerEvents: cardOpacity > 0.2 ? 'auto' : 'none',
                    }}
                    onClick={() => {
                      if (!isCenter && absOffset <= 2) {
                        stepSpotlight(offset);
                      }
                    }}
                    className={`absolute flex w-[286px] origin-center flex-col justify-between overflow-hidden rounded-[24px] bg-white p-4 transition-shadow duration-300 sm:w-[296px] ${
                      isCenter
                        ? 'h-[455px] border border-[#0047B3]/20 shadow-[0_24px_56px_-16px_rgba(2,27,77,0.20)] sm:h-[475px] sm:p-5'
                        : 'h-[420px] cursor-pointer border border-slate-200/80 shadow-[0_14px_34px_-14px_rgba(2,27,77,0.12)] hover:border-[#0047B3]/35 sm:h-[430px]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          isCenter
                            ? 'bg-[#FFF3CC] text-[#7A5200]'
                            : 'bg-[#F5EFE4] text-[#735D43]'
                        }`}
                      >
                        {badgeLabel}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSaved(item);
                        }}
                        aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                        className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                          saved
                            ? 'bg-red-50 text-red-600'
                            : 'text-slate-400 hover:bg-slate-100 hover:text-red-500'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="mt-2.5 flex flex-col items-center">
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={(e) => {
                          if (!isCenter) e.preventDefault();
                        }}
                        className="block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F6F3ED]"
                      >
                        <ProductImage
                          src={item.image}
                          alt={item.imageAlt}
                          title={item.name}
                          className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                      </Link>

                      <div className="mt-3 flex items-center justify-center gap-1.5">
                        {item.variants.slice(0, 3).map((v) => {
                          const selected = v.id === activeVariantId;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSpotlightVariants((prev) => ({
                                  ...prev,
                                  [item.id]: v.id,
                                }));
                              }}
                              title={v.name}
                              aria-label={`Select ${v.name}`}
                              className={`h-2 w-2 rounded-full transition-all ${
                                selected
                                  ? 'w-4 bg-[#0047B3]'
                                  : 'bg-slate-300 hover:bg-slate-400'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-2.5">
                      <h3
                        className={`line-clamp-1 font-display font-bold text-slate-950 ${
                          isCenter ? 'text-lg sm:text-xl' : 'text-base'
                        }`}
                      >
                        {isCenter ? (
                          <Link
                            to={`/product/${item.slug}`}
                            className="hover:text-[#0047B3]"
                          >
                            {item.name}
                          </Link>
                        ) : (
                          item.name
                        )}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {item.tagline}
                      </p>

                      <div className="mt-2.5 flex items-center gap-1 font-mono text-xs font-medium text-slate-700 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-[#FFC20E] text-[#FFC20E]" />
                        <span className="font-bold">{item.rating.toFixed(1)}</span>
                        <span className="text-slate-400">({item.reviewCount})</span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-baseline gap-1.5">
                        <span
                          className={`font-mono font-bold text-slate-950 tabular-nums ${
                            isCenter ? 'text-xl' : 'text-lg'
                          }`}
                        >
                          {formatPrice(item.price)}
                        </span>
                        {isCenter && (
                          <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                            {formatPrice(item.compareAtPrice)}
                          </span>
                        )}
                      </div>

                      {isCenter ? (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSpotlightAdd(item);
                          }}
                          className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition-colors whitespace-nowrap ${
                            isAdded
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#0047B3] text-white hover:bg-[#021B4D]'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Added</span>
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="h-3.5 w-3.5" />
                              <span>Add to Cart</span>
                            </>
                          )}
                        </motion.button>
                      ) : (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSpotlightAdd(item);
                          }}
                          aria-label={`Add ${item.name} to bag`}
                          className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                            isAdded
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#F3EDE3] text-[#7A5934] hover:bg-[#0047B3] hover:text-white'
                          }`}
                        >
                          {isAdded ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <ShoppingCart className="h-4 w-4" />
                          )}
                        </motion.button>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </motion.div>
          </div>

          {/* Bottom Interactive Scroll Indicator Dots */}
          <div className="mt-4 flex items-center justify-center gap-2.5">
            {products.map((item, idx) => {
              const active = idx === normalizedSpotlightIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => jumpSpotlightToProduct(idx)}
                  aria-label={`Center ${item.name}`}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    active
                      ? 'w-7 bg-[#0047B3]'
                      : 'w-2.5 border border-[#0047B3]/35 bg-white hover:border-[#0047B3]'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 5B: Trending Products Showcase */}
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#0047B3]">
                <Flame className="h-3.5 w-3.5 text-[#FFC20E]" />
                <span>Most Loved Releases</span>
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Trending Products
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFD] p-1">
                {(['All', 'Top Value', 'Gift Ready'] as const).map((tab) => {
                  const active = trendingTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setTrendingTab(tab)}
                      className={`relative rounded-full px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active ? 'text-white' : 'text-slate-600 hover:text-[#0047B3]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="split-trending-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[#0047B3]"
                        />
                      )}
                      <span className="relative z-10">{tab}</span>
                    </button>
                  );
                })}
              </div>

              <Link
                to="/shop"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052CC] hover:text-[#00358A] sm:text-sm"
              >
                <span>View All Trending</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={trendingTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: STUDIO_EASE }}
              className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              {splitTrendingItems.map((item) => {
                const vid = trendingVariants[item.id] ?? item.variants[0]?.id ?? 'default';
                const activeVar =
                  item.variants.find((v) => v.id === vid) ??
                  item.variants[0] ?? {
                    id: 'default',
                    name: 'Studio Standard',
                    swatchHex: '#0047B3',
                    image: item.image,
                  };
                const isAdded = trendingAddedId === item.id;

                return (
                  <article
                    key={item.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-[#F8FAFD] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0047B3]/35 hover:bg-white hover:shadow-md"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-white">
                      <Link
                        to={`/product/${item.slug}`}
                        className="block h-full w-full"
                      >
                        <ProductImage
                          src={item.image}
                          alt={item.imageAlt}
                          title={item.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openQuickView(item)}
                        aria-label={`Quick view ${item.name}`}
                        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-slate-700 opacity-0 shadow-xs transition-opacity group-hover:opacity-100 focus:opacity-100 hover:text-[#0047B3]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0052CC]">
                            {item.category}
                          </span>
                          <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold text-slate-600 tabular-nums">
                            <Star className="h-3 w-3 fill-[#FFC20E] text-[#FFC20E]" />
                            {item.rating.toFixed(1)}
                          </span>
                        </div>

                        <h3 className="mt-0.5 line-clamp-1 font-display text-sm font-bold text-slate-950">
                          <Link
                            to={`/product/${item.slug}`}
                            className="hover:text-[#0047B3]"
                          >
                            {item.name}
                          </Link>
                        </h3>

                        <div className="mt-2 flex items-center gap-1.5">
                          {item.variants.map((v) => {
                            const selected = v.id === activeVar.id;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() =>
                                  setTrendingVariants((prev) => ({
                                    ...prev,
                                    [item.id]: v.id,
                                  }))
                                }
                                title={v.name}
                                aria-label={`Select ${v.name}`}
                                className={`h-3.5 w-3.5 rounded-full border transition-transform ${
                                  selected
                                    ? 'scale-115 border-[#0047B3] ring-2 ring-[#0047B3]/20'
                                    : 'border-slate-300 hover:scale-105'
                                }`}
                                style={{ backgroundColor: v.swatchHex }}
                              />
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-sm font-bold text-[#0047B3] tabular-nums">
                            {formatPrice(item.price)}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 line-through tabular-nums">
                            {formatPrice(item.compareAtPrice)}
                          </span>
                        </div>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleTrendingCardAdd(item)}
                          aria-label={`Add ${item.name} to bag`}
                          className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                            isAdded
                              ? 'border-[#0047B3] bg-[#0047B3] text-[#FFC20E]'
                              : 'border-slate-200 bg-white text-[#0047B3] hover:border-[#0047B3] hover:bg-[#0047B3] hover:text-white'
                          }`}
                        >
                          {isAdded ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <ShoppingCart className="h-3.5 w-3.5" />
                          )}
                        </motion.button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Section 6: About Fifty Dollar Shop */}
      <section className="border-t border-slate-200/70 bg-[#F6F8FC] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left Editorial Narrative */}
            <div className="lg:col-span-6">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#0047B3]">
                Our Studio Philosophy
              </span>
              <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                About Fifty Dollar Shop
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Every design object in our studio—from 316L steel sunray watches and hybrid ANC audio to 22% French fragrances and full-grain leather carry—is engineered direct with partner workshops and priced strictly at{' '}
                <span className="font-semibold text-[#0047B3]">{formatPrice(50)} flat</span>.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
                {[
                  { val: formatPrice(50, { compact: true }), label: 'Flat Every Item' },
                  { val: String(categories.length), label: 'Studio Categories' },
                  { val: '4.9 ★', label: 'Collector Rating' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-2xs"
                  >
                    <span className="block font-mono text-xl font-bold text-[#0047B3] tabular-nums sm:text-2xl">
                      {stat.val}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
                      {stat.label}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/about"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0047B3] px-6 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#00358A] sm:text-sm"
                >
                  <span>Read Our Full Story</span>
                  <ArrowRight className="h-4 w-4 text-[#FFC20E]" />
                </Link>
                <Link
                  to="/shop"
                  className="inline-flex min-h-[42px] items-center rounded-full border border-slate-300 bg-white px-5 py-2 text-xs font-semibold text-[#021B4D] transition-colors hover:border-[#0047B3] hover:text-[#0047B3] sm:text-sm"
                >
                  Explore Collection
                </Link>
              </div>
            </div>

            {/* Right Interactive Value Architecture Card */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-[#0047B3]/15 bg-white p-6 shadow-md sm:p-8">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFD] p-1">
                  {ABOUT_PILLARS.map((pillar) => {
                    const active = pillar.id === activeAboutTab;
                    return (
                      <button
                        key={pillar.id}
                        type="button"
                        onClick={() => setActiveAboutTab(pillar.id)}
                        className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          active ? 'text-white' : 'text-slate-600 hover:text-[#0047B3]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="about-pillar-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-[#0047B3]"
                          />
                        )}
                        <span className="relative z-10">{pillar.tab}</span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentAboutPillar.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: STUDIO_EASE }}
                    className="mt-6"
                  >
                    <h3 className="font-display text-xl font-bold leading-snug text-slate-950 sm:text-2xl">
                      {currentAboutPillar.headline}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                      {currentAboutPillar.body}
                    </p>

                    <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-[#EEF4FF] p-4">
                      <div>
                        <span className="block text-[11px] font-medium text-slate-500">
                          {currentAboutPillar.statLeftLabel}
                        </span>
                        <span className="mt-1 block font-mono text-lg font-bold text-slate-800 tabular-nums">
                          {currentAboutPillar.statLeftValue}
                        </span>
                      </div>
                      <div className="border-l border-[#0047B3]/15 pl-4">
                        <span className="block text-[11px] font-medium text-[#0047B3]">
                          {currentAboutPillar.statRightLabel}
                        </span>
                        <span className="mt-1 block font-mono text-lg font-bold text-[#0047B3] tabular-nums">
                          {currentAboutPillar.statRightValue}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6B: Why Choose Us — Numbered Editorial Pillars */}
      <section className="border-t border-slate-200/70 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-sans text-3xl font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-4xl">
            Why
            <br />
            choose us
          </h2>

          <div className="mt-12 grid grid-cols-1 gap-10 sm:mt-14 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
            {WHY_CHOOSE_FEATURES.map((feat, idx) => {
              const isActive = activeWhyIndex === idx;
              const isSecondaryMuted = idx === 3;
              return (
                <Link
                  key={feat.id}
                  to={feat.to}
                  onMouseEnter={() => setActiveWhyIndex(idx)}
                  onFocus={() => setActiveWhyIndex(idx)}
                  className="group block text-center focus:outline-none"
                >
                  <div className="mx-auto flex h-[2.85rem] items-start justify-center overflow-hidden sm:h-[3.25rem]">
                    <span
                      className={`font-sans text-[4.75rem] font-extrabold leading-[0.86] tracking-tight tabular-nums transition-colors duration-200 sm:text-[5.5rem] ${
                        isActive
                          ? 'text-[#3563E9]'
                          : isSecondaryMuted
                            ? 'text-slate-400 group-hover:text-[#3563E9]'
                            : 'text-slate-300 group-hover:text-[#3563E9]'
                      }`}
                    >
                      {feat.num}
                    </span>
                  </div>

                  <h3 className="mt-4 font-sans text-sm font-bold tracking-tight text-slate-950 transition-colors duration-200 group-hover:text-[#0047B3] sm:text-[15px]">
                    {feat.title}
                  </h3>
                  <p className="mx-auto mt-2 max-w-[215px] text-xs leading-relaxed text-slate-500">
                    {feat.id === 'flat-pricing'
                      ? `Every timepiece, audio piece, and leather essential ships at one honest ${formatPrice(50, { compact: true })} price with zero hidden markups.`
                      : feat.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 7: Customer Reviews */}
      <section className="border-t border-slate-200/70 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#0047B3]">
                Verified Collectors · 4.9 / 5.0
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Customer Reviews
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-1.5 rounded-full border border-[#0047B3]/15 bg-[#EEF4FF] px-3.5 py-1.5 font-mono text-xs font-semibold text-[#021B4D] sm:inline-flex tabular-nums">
                <Star className="h-3.5 w-3.5 fill-[#FFC20E] text-[#FFC20E]" />
                <span>4.9 Average · {homeReviews.length} Featured Reviews</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setReviewPage((prev) => (prev - 1 + totalReviewPages) % totalReviewPages)
                  }
                  aria-label="Previous reviews"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                  {String(safeReviewPage + 1).padStart(2, '0')} / {String(totalReviewPages).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => setReviewPage((prev) => (prev + 1) % totalReviewPages)}
                  aria-label="Next reviews"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={reviewPage}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: STUDIO_EASE }}
              className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3"
            >
              {visibleReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-[#F8FAFD] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0047B3]/35 hover:bg-white hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star
                            key={i}
                            className="h-4 w-4 fill-[#FFC20E] text-[#FFC20E]"
                          />
                        ))}
                      </div>
                      <Quote className="h-5 w-5 text-[#0047B3]/25" />
                    </div>

                    <h3 className="mt-4 font-display text-base font-bold leading-snug text-slate-950">
                      &ldquo;{rev.title}&rdquo;
                    </h3>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {rev.comment}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-slate-200/70 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-display text-sm font-bold text-slate-950">
                          {rev.author}
                        </p>
                        <p className="text-[11px] text-slate-500">{rev.role}</p>
                      </div>
                      <Link
                        to={`/product/${rev.productSlug}`}
                        className="rounded-full bg-[#EEF4FF] px-3 py-1 text-[10px] font-semibold text-[#0047B3] transition-colors hover:bg-[#0047B3] hover:text-white whitespace-nowrap"
                      >
                        {rev.category} →
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Section 8: Dedicated Studio Newsletter */}
      <section className="border-t border-slate-200/70 bg-[#F6F8FC] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#021B4D] via-[#033A9E] to-[#0058E6] p-7 text-white shadow-xl sm:p-10 lg:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#FFC20E]/15 blur-3xl"
            />

            <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#FFC20E]">
                  <Mail className="h-3.5 w-3.5" />
                  <span>Series 02 Studio Dispatches</span>
                </span>
                <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                  Stay First on Every $50 Drop
                </h2>
                <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-blue-100/90">
                  Subscribe for early access to limited seasonal batches, holiday gift pairings, and private restock alerts straight to your inbox.
                </p>

                <div className="mt-5 flex flex-wrap gap-4 text-xs font-medium text-blue-100">
                  {['Early Access Drops', 'Restock Alerts', 'Gift Pairing Guides'].map(
                    (perk) => (
                      <span key={perk} className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#FFC20E]" />
                        <span>{perk}</span>
                      </span>
                    )
                  )}
                </div>
              </div>

              <div className="lg:col-span-6">
                {newsletterSubscribed ? (
                  <div className="rounded-2xl border border-[#FFC20E]/40 bg-white/10 p-6 backdrop-blur-md">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#FFC20E]" />
                      <div>
                        <h3 className="font-display text-lg font-bold text-white">
                          Welcome to the Studio List
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-blue-100 sm:text-sm">
                          You&rsquo;re subscribed. Look out for Series 02 releases and instant notifications when limited runs restock.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleNewsletterSubmit}
                    className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md sm:p-5"
                  >
                    <label
                      htmlFor="home-newsletter-email"
                      className="block text-xs font-semibold text-blue-100"
                    >
                      Email Address
                    </label>
                    <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
                      <input
                        id="home-newsletter-email"
                        type="email"
                        required
                        value={newsletterEmail}
                        onChange={(e) => setNewsletterEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="min-h-[44px] flex-1 rounded-xl bg-white px-4 text-sm text-slate-950 placeholder:text-slate-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] shrink-0 rounded-xl bg-[#FFC20E] px-6 py-2.5 text-sm font-bold text-[#021B4D] transition-colors hover:bg-[#FFD13B]"
                      >
                        Subscribe Now
                      </button>
                    </div>
                    <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-blue-100/80">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#FFC20E]" />
                      <span>Zero spam. One-click unsubscribe anytime.</span>
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 9: Social Media Hub (Instagram, Facebook, TikTok, YouTube) */}
      <section className="border-t border-slate-200/70 bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#0047B3]">
                Connect With Us
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Follow Fifty Dollar Shop
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Join our collector community across Instagram, Facebook, TikTok, and YouTube.
              </p>
            </div>

            <Link
              to="/contact"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052CC] transition-colors hover:text-[#00358A] sm:text-sm whitespace-nowrap"
            >
              <span>Media &amp; Creator Inquiries</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SOCIAL_CHANNELS.map((social) => (
              <a
                key={social.id}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-[#F8FAFD] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#0047B3] hover:bg-gradient-to-br hover:from-[#02215E] hover:to-[#0047B3] hover:text-white hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#0047B3]/15 bg-white text-[#0047B3] transition-colors group-hover:border-white/20 group-hover:bg-white/15 group-hover:text-[#FFC20E]">
                      {social.id === 'instagram' && (
                        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
                          <rect x="3" y="3" width="18" height="18" rx="5" />
                          <circle cx="12" cy="12" r="4" />
                          <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
                        </svg>
                      )}
                      {social.id === 'facebook' && (
                        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                          <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5H16.5V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.5v3h2.6V21h3.4z" />
                        </svg>
                      )}
                      {social.id === 'tiktok' && (
                        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                          <path d="M19.6 7.8a4.7 4.7 0 0 1-3.4-1.5 4.8 4.8 0 0 1-1.3-3.3h-3v12.2a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.6a5.6 5.6 0 1 0 4.8 5.6V8.9a7.7 7.7 0 0 0 4.7 1.6V7.8z" />
                        </svg>
                      )}
                      {social.id === 'youtube' && (
                        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                          <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.2V8.8l5.2 3.2-5.2 3.2z" />
                        </svg>
                      )}
                    </span>

                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#0047B3] transition-colors group-hover:text-[#FFC20E]">
                      <span>{social.followers}</span>
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-lg font-bold text-slate-950 transition-colors group-hover:text-white">
                    {social.name}
                  </h3>
                  <p className="font-mono text-xs font-medium text-[#0052CC] transition-colors group-hover:text-[#FFC20E]">
                    {social.handle}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 transition-colors group-hover:text-blue-100/90">
                    {social.tagline}
                  </p>
                </div>

                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#0047B3] transition-colors group-hover:text-white">
                  <span>Follow on {social.name}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
