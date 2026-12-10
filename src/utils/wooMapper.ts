import type { CategoryDefinition, Product } from '../data/products.ts';

export const WOO_FLAT_PRICE_USD = 50;

export interface WcCategoryRaw {
  id: number;
  name: string;
  slug: string;
  parent?: number;
  description?: string;
  count?: number;
  image?: {
    id?: number;
    src?: string;
    alt?: string;
  } | null;
}

export interface WcProductImageRaw {
  id: number;
  src: string;
  name?: string;
  alt?: string;
}

export interface WcProductCategoryRef {
  id: number;
  name: string;
  slug: string;
}

export interface WcProductAttributeRaw {
  id: number;
  name: string;
  options?: string[];
  terms?: Array<{ id: number; name: string; slug: string }>;
}

export interface WcProductRaw {
  id: number;
  name: string;
  slug: string;
  sku?: string;
  status?: string;
  description?: string;
  short_description?: string;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  prices?: {
    price?: string;
    regular_price?: string;
    sale_price?: string;
    currency_minor_unit?: number;
  };
  stock_status?: string;
  is_in_stock?: boolean;
  low_stock_remaining?: number | null;
  average_rating?: string;
  rating_count?: number;
  review_count?: number;
  categories?: WcProductCategoryRef[];
  tags?: Array<{ id: number; name: string; slug: string }>;
  images?: WcProductImageRaw[];
  attributes?: WcProductAttributeRaw[];
}

export function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#039;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&rsquo;': '\u2019',
    '&lsquo;': '\u2018',
    '&rdquo;': '\u201d',
    '&ldquo;': '\u201c',
    '&ndash;': '\u2013',
    '&mdash;': '\u2014',
    '&hellip;': '\u2026',
    '&trade;': '\u2122',
    '&reg;': '\u00ae',
    '&copy;': '\u00a9',
    '&deg;': '\u00b0',
  };

  return input
    .replace(
      /&(amp|lt|gt|quot|#039|apos|nbsp|rsquo|lsquo|rdquo|ldquo|ndash|mdash|hellip|trade|reg|copy|deg);/gi,
      (m) => named[m.toLowerCase()] ?? m
    )
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    });
}

export function stripHtmlCleanly(rawHtml: string | undefined): string {
  if (!rawHtml) return '';
  const withoutScripts = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const withBreaks = withoutScripts
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(withBreaks).replace(/\s+/g, ' ').trim();
}

export function sanitizeImageUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeSafeClientUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return sanitizeImageUrl(trimmed);
}


export function mapWooProduct(raw: WcProductRaw): Product {
  const name = decodeHtmlEntities((raw.name ?? '').trim()) || `Product #${raw.id}`;
  const slug = (raw.slug ?? '').trim() || `product-${raw.id}`;
  const sku = (raw.sku ?? '').trim() || `WC-${raw.id}`;

  const rawCategories = Array.isArray(raw.categories) ? raw.categories : [];
  const categoryNames = rawCategories
    .map((c) => decodeHtmlEntities((c.name ?? '').trim()))
    .filter(Boolean);
  const categorySlugs = rawCategories
    .map((c) => (c.slug ?? '').trim().toLowerCase())
    .filter(Boolean);

  const primaryCategory = categoryNames[0] ?? 'Uncategorized';
  const normalizedCategories =
    categoryNames.length > 0 ? categoryNames : [primaryCategory];
  const normalizedSlugs =
    categorySlugs.length > 0 ? categorySlugs : ['uncategorized'];

  const galleryImages = (Array.isArray(raw.images) ? raw.images : [])
    .map((img) => sanitizeImageUrl(img?.src))
    .filter(Boolean);
  const primaryImage = galleryImages[0] ?? '';
  const imageAlt =
    decodeHtmlEntities((raw.images?.[0]?.alt ?? '').trim()) || name;

  const shortDesc = stripHtmlCleanly(raw.short_description);
  const fullDesc = stripHtmlCleanly(raw.description);
  const description =
    fullDesc || shortDesc || `${name} — Studio curated edition priced at $50.00 flat.`;
  const tagline =
    shortDesc ||
    (description.length > 130 ? `${description.slice(0, 127).trim()}...` : description);

  let parsedRegular = Number(raw.regular_price);
  if ((!Number.isFinite(parsedRegular) || parsedRegular <= 0) && raw.prices?.regular_price) {
    const minorUnit = Number(raw.prices.currency_minor_unit ?? 2);
    const divisor = Math.pow(10, Number.isFinite(minorUnit) ? minorUnit : 2);
    parsedRegular = Number(raw.prices.regular_price) / divisor;
  }
  const compareAtPrice =
    Number.isFinite(parsedRegular) && parsedRegular > WOO_FLAT_PRICE_USD
      ? parsedRegular
      : WOO_FLAT_PRICE_USD;

  const avgRating = Number(raw.average_rating);
  const rating = Number.isFinite(avgRating) && avgRating > 0 ? avgRating : 5.0;
  const rawReviews = raw.rating_count ?? raw.review_count ?? 0;
  const reviewCount = Number.isFinite(rawReviews) && rawReviews > 0 ? rawReviews : 0;

  const tags = (Array.isArray(raw.tags) ? raw.tags : [])
    .map((t) => decodeHtmlEntities((t.name ?? '').trim()))
    .filter(Boolean);

  const isOutOfStock =
    raw.stock_status === 'outofstock' || raw.is_in_stock === false;
  const isLowStock =
    raw.stock_status === 'low_stock' ||
    (typeof raw.low_stock_remaining === 'number' && raw.low_stock_remaining > 0);

  const specs: Array<{ label: string; value: string }> = [
    { label: 'Studio Price', value: '$50.00 Flat' },
    { label: 'Category', value: normalizedCategories.join(', ') },
    { label: 'SKU', value: sku },
    {
      label: 'Availability',
      value: isOutOfStock ? 'Out of Stock' : 'In Stock',
    },
  ];

  if (Array.isArray(raw.attributes)) {
    for (const attr of raw.attributes) {
      const label = decodeHtmlEntities((attr.name ?? '').trim());
      const value = Array.isArray(attr.options)
        ? attr.options.map((o) => decodeHtmlEntities(String(o))).join(', ')
        : Array.isArray(attr.terms)
          ? attr.terms
              .map((t) => decodeHtmlEntities(String(t?.name ?? '')))
              .filter(Boolean)
              .join(', ')
          : '';
      if (label && value) {
        specs.push({ label, value });
      }
    }
  }

  return {
    id: `wc-${raw.id}`,
    wooId: raw.id,
    slug,
    sku,
    name,
    tagline,
    category: primaryCategory,
    categories: normalizedCategories,
    categorySlugs: normalizedSlugs,
    colorFamily: 'Navy',
    colorHex: '#0047B3',
    formatLabel: normalizedCategories[0] ?? 'Standard',
    tags,
    price: WOO_FLAT_PRICE_USD,
    compareAtPrice,
    statusLabel: isLowStock ? 'Limited Run' : 'In Stock',
    rating,
    reviewCount,
    image: primaryImage,
    galleryImages,
    imageAlt,
    description,
    craftStory:
      'Every edition in the Fifty Dollar Shop catalog is priced strictly at $50.00 flat with free shipping and direct workshop sourcing.',
    highlights: [
      'Flat studio release price: $50.00',
      `Category: ${normalizedCategories.join(', ')}`,
      `Direct verified release (SKU ${sku})`,
    ],
    variants: [
      {
        id: 'standard',
        name: 'Studio Standard',
        swatchHex: '#0047B3',
        editionNote: primaryCategory,
      },
    ],
    specs,
    careInstructions:
      'Inspect care details enclosed with your shipment or contact studio support at contact@fiftydollarshop.com.',
    shippingSummary: 'Free shipping · Fixed flat at $50.00',
    seoTitle: `${name} ($50.00) – Fifty Dollar Shop`,
    seoDescription: tagline,
    seoKeywords: [name, ...normalizedCategories, '$50 flat', 'Fifty Dollar Shop'],
    reviews: [],
  };
}

export function mapWooCategories(
  rawCategories: WcCategoryRaw[],
  mappedProducts: Product[]
): CategoryDefinition[] {
  const orderedPriority = ['merry christmas', 'new year 2027', 'curated gifts'];

  const filtered = rawCategories.filter((cat) => {
    const cleanName = decodeHtmlEntities((cat.name ?? '').trim());
    if (!cleanName) return false;
    const isUncategorized =
      cat.slug?.toLowerCase() === 'uncategorized' ||
      cleanName.toLowerCase() === 'uncategorized';
    if (isUncategorized) return false;
    const matchingCount = mappedProducts.filter(
      (p) =>
        p.categories?.some((c) => c.toLowerCase() === cleanName.toLowerCase()) ||
        p.categorySlugs?.includes((cat.slug ?? '').toLowerCase())
    ).length;
    return (cat.count ?? 0) > 0 || matchingCount > 0;
  });

  const mapped: CategoryDefinition[] = filtered.map((cat) => {
    const cleanName = decodeHtmlEntities((cat.name ?? '').trim());
    const cleanSlug =
      (cat.slug ?? '').trim() || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const firstProductInCat = mappedProducts.find(
      (p) =>
        p.categories?.some((c) => c.toLowerCase() === cleanName.toLowerCase()) ||
        p.categorySlugs?.includes(cleanSlug.toLowerCase())
    );
    const liveCount = mappedProducts.filter(
      (p) =>
        p.categories?.some((c) => c.toLowerCase() === cleanName.toLowerCase()) ||
        p.categorySlugs?.includes(cleanSlug.toLowerCase())
    ).length;

    const image = sanitizeImageUrl(cat.image?.src) || firstProductInCat?.image || '';
    const desc =
      stripHtmlCleanly(cat.description) ||
      `Explore all ${cleanName} studio releases priced strictly at $50.00 flat.`;

    return {
      id: cleanName,
      wooId: cat.id,
      slug: cleanSlug,
      label: cleanName,
      image,
      shortNote: `${liveCount} ${liveCount === 1 ? 'Product' : 'Products'} · $50 Flat`,
      headline: `${cleanName} — curated releases at $50 flat.`,
      description: desc,
      highlightSpec: `$50.00 Flat · ${liveCount} Live Releases`,
      wooCount: liveCount,
    };
  });

  return mapped.sort((a, b) => {
    const idxA = orderedPriority.indexOf(a.label.toLowerCase());
    const idxB = orderedPriority.indexOf(b.label.toLowerCase());
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return (b.wooCount ?? 0) - (a.wooCount ?? 0);
  });
}

export function mapWooRawPayload(
  rawCategories: WcCategoryRaw[],
  rawProducts: WcProductRaw[]
): { products: Product[]; categories: CategoryDefinition[] } {
  const publishedProducts = rawProducts.filter(
    (p) => !p.status || p.status === 'publish'
  );
  const products = publishedProducts.map(mapWooProduct);
  const categories = mapWooCategories(rawCategories, products);
  return { products, categories };
}
