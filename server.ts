import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const WOO_BASE_URL =
  'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-json/wc/v3/';
const WOO_STORE_BASE_URL =
  'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-json/wc/store/v1/';

const FLAT_PRICE_USD = 50;
const CACHE_TTL_MS = 30_000;

interface WcCategoryRaw {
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

interface WcProductImageRaw {
  id: number;
  src: string;
  name?: string;
  alt?: string;
}

interface WcProductCategoryRef {
  id: number;
  name: string;
  slug: string;
}

interface WcProductAttributeRaw {
  id: number;
  name: string;
  options?: string[];
  terms?: Array<{ id: number; name: string; slug: string }>;
}

interface WcProductRaw {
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

interface MappedProduct {
  id: string;
  wooId: number;
  slug: string;
  sku: string;
  name: string;
  tagline: string;
  category: string;
  categories: string[];
  categorySlugs: string[];
  colorFamily: 'Navy' | 'Charcoal' | 'Amber' | 'Alabaster' | 'Brass';
  colorHex: string;
  formatLabel: string;
  tags: string[];
  price: number;
  compareAtPrice: number;
  statusLabel: 'In Stock' | 'Limited Run';
  rating: number;
  reviewCount: number;
  image: string;
  galleryImages: string[];
  imageAlt: string;
  description: string;
  craftStory: string;
  highlights: string[];
  variants: Array<{
    id: string;
    name: string;
    swatchHex: string;
    editionNote: string;
  }>;
  specs: Array<{ label: string; value: string }>;
  careInstructions: string;
  shippingSummary: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  reviews: Array<{
    id: string;
    author: string;
    role: string;
    rating: number;
    date: string;
    title: string;
    comment: string;
    verifiedVariant: string;
  }>;
}

interface MappedCategory {
  id: string;
  wooId: number;
  slug: string;
  label: string;
  image: string;
  shortNote: string;
  headline: string;
  description: string;
  highlightSpec: string;
  wooCount: number;
}

interface CachedCatalogPayload {
  fetchedAt: number;
  source: 'wc-v3' | 'wc-store-v1';
  products: MappedProduct[];
  categories: MappedCategory[];
}

let catalogCache: CachedCatalogPayload | null = null;

function decodeHtmlEntities(input: string): string {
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

function stripHtmlCleanly(rawHtml: string | undefined): string {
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

function sanitizeImageUrl(raw: unknown): string {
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

function getWooCredentials(): { key: string; secret: string } | null {
  const key = (process.env.WOOCOMMERCE_API_KEY ?? '').trim();
  const secret = (process.env.WOOCOMMERCE_API_SECRET ?? '').trim();
  if (!key || !secret) return null;
  return { key, secret };
}

async function fetchWooPage<T>(
  endpoint: string,
  params: Record<string, string | number>,
  creds: { key: string; secret: string }
): Promise<{ data: T; totalPages: number }> {
  const cleanEndpoint = endpoint.replace(/^\/+/, '');
  const baseUrl = new URL(cleanEndpoint, WOO_BASE_URL);
  for (const [k, v] of Object.entries(params)) {
    baseUrl.searchParams.set(k, String(v));
  }

  const basicToken = Buffer.from(`${creds.key}:${creds.secret}`).toString('base64');

  // Attempt 1: HTTP Basic Auth header (recommended over HTTPS)
  let response = await fetch(baseUrl.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Basic ${basicToken}`,
      Accept: 'application/json',
      'User-Agent': 'FiftyDollarShop-Storefront/1.0',
    },
  });

  // Fallback for shared/Hostinger hosts that strip Authorization headers before PHP
  if (response.status === 401 || response.status === 403) {
    const queryAuthUrl = new URL(baseUrl.toString());
    queryAuthUrl.searchParams.set('consumer_key', creds.key);
    queryAuthUrl.searchParams.set('consumer_secret', creds.secret);
    response = await fetch(queryAuthUrl.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'FiftyDollarShop-Storefront/1.0',
      },
    });
  }

  if (!response.ok) {
    throw new Error(`WooCommerce API responded with HTTP ${response.status}`);
  }

  const totalPagesHeader = response.headers.get('x-wp-totalpages');
  const totalPages = Math.max(1, Number(totalPagesHeader) || 1);
  const data = (await response.json()) as T;
  return { data, totalPages };
}

async function fetchPublicStorePage<T>(
  endpoint: string,
  params: Record<string, string | number>
): Promise<{ data: T; totalPages: number }> {
  const cleanEndpoint = endpoint.replace(/^\/+/, '');
  const baseUrl = new URL(cleanEndpoint, WOO_STORE_BASE_URL);
  for (const [k, v] of Object.entries(params)) {
    baseUrl.searchParams.set(k, String(v));
  }

  const response = await fetch(baseUrl.toString(), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'User-Agent': 'FiftyDollarShop-Storefront/1.0',
    },
  });

  if (!response.ok) {
    throw new Error(`WooCommerce Store API responded with HTTP ${response.status}`);
  }

  const totalPagesHeader = response.headers.get('x-wp-totalpages');
  const totalPages = Math.max(1, Number(totalPagesHeader) || 1);
  const data = (await response.json()) as T;
  return { data, totalPages };
}

async function fetchPaginated<T>(
  fetcher: (page: number) => Promise<{ data: T[]; totalPages: number }>,
  maxPages: number
): Promise<T[]> {
  const collected: T[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const res = await fetcher(page);
    if (Array.isArray(res.data)) {
      collected.push(...res.data);
    }
    totalPages = res.totalPages;
    page += 1;
  } while (page <= totalPages && page <= maxPages);

  return collected;
}

function mapWooProduct(raw: WcProductRaw): MappedProduct {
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

  // Enforce $50 flat price rule on all products
  let parsedRegular = Number(raw.regular_price);
  if ((!Number.isFinite(parsedRegular) || parsedRegular <= 0) && raw.prices?.regular_price) {
    const minorUnit = Number(raw.prices.currency_minor_unit ?? 2);
    const divisor = Math.pow(10, Number.isFinite(minorUnit) ? minorUnit : 2);
    parsedRegular = Number(raw.prices.regular_price) / divisor;
  }
  const compareAtPrice =
    Number.isFinite(parsedRegular) && parsedRegular > FLAT_PRICE_USD
      ? parsedRegular
      : FLAT_PRICE_USD;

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
          ? attr.terms.map((t) => decodeHtmlEntities(String(t?.name ?? ''))).filter(Boolean).join(', ')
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
    price: FLAT_PRICE_USD,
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

function mapWooCategories(
  rawCategories: WcCategoryRaw[],
  mappedProducts: MappedProduct[]
): MappedCategory[] {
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
        p.categories.some((c) => c.toLowerCase() === cleanName.toLowerCase()) ||
        p.categorySlugs.includes((cat.slug ?? '').toLowerCase())
    ).length;
    return (cat.count ?? 0) > 0 || matchingCount > 0;
  });

  const mapped: MappedCategory[] = filtered.map((cat) => {
    const cleanName = decodeHtmlEntities((cat.name ?? '').trim());
    const cleanSlug =
      (cat.slug ?? '').trim() || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const firstProductInCat = mappedProducts.find(
      (p) =>
        p.categories.some((c) => c.toLowerCase() === cleanName.toLowerCase()) ||
        p.categorySlugs.includes(cleanSlug.toLowerCase())
    );
    const liveCount = mappedProducts.filter(
      (p) =>
        p.categories.some((c) => c.toLowerCase() === cleanName.toLowerCase()) ||
        p.categorySlugs.includes(cleanSlug.toLowerCase())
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
    return b.wooCount - a.wooCount;
  });
}

async function fetchLiveCatalog(forceRefresh = false): Promise<CachedCatalogPayload> {
  const now = Date.now();
  if (!forceRefresh && catalogCache && now - catalogCache.fetchedAt < CACHE_TTL_MS) {
    return catalogCache;
  }

  let rawCategories: WcCategoryRaw[] = [];
  let rawProducts: WcProductRaw[] = [];
  let source: 'wc-v3' | 'wc-store-v1' = 'wc-store-v1';

  const creds = getWooCredentials();
  if (creds) {
    try {
      const [cats, prods] = await Promise.all([
        fetchPaginated(
          (page) =>
            fetchWooPage<WcCategoryRaw[]>(
              'products/categories',
              { per_page: 100, page },
              creds
            ),
          10
        ),
        fetchPaginated(
          (page) =>
            fetchWooPage<WcProductRaw[]>('products', { per_page: 100, page }, creds),
          20
        ),
      ]);
      rawCategories = cats;
      rawProducts = prods;
      source = 'wc-v3';
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.warn(
        '[woocommerce] wc/v3 authenticated fetch failed, falling back to live Store REST API:',
        message
      );
    }
  }

  if (rawProducts.length === 0) {
    const [cats, prods] = await Promise.all([
      fetchPaginated(
        (page) =>
          fetchPublicStorePage<WcCategoryRaw[]>('products/categories', {
            per_page: 100,
            page,
          }),
        10
      ),
      fetchPaginated(
        (page) =>
          fetchPublicStorePage<WcProductRaw[]>('products', {
            per_page: 100,
            page,
          }),
        20
      ),
    ]);
    rawCategories = cats;
    rawProducts = prods;
    source = 'wc-store-v1';
  }

  const publishedProducts = rawProducts.filter(
    (p) => !p.status || p.status === 'publish'
  );
  const products = publishedProducts.map(mapWooProduct);
  const categories = mapWooCategories(rawCategories, products);

  const payload: CachedCatalogPayload = {
    fetchedAt: now,
    source,
    products,
    categories,
  };
  catalogCache = payload;
  return payload;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.get('/api/health', (_req: Request, res: Response) => {
    const configured = Boolean(getWooCredentials());
    res.json({
      ok: true,
      woocommerceConfigured: configured,
      fallbackStoreApi: true,
    });
  });

  app.get('/api/woocommerce/catalog', async (req: Request, res: Response) => {
    const forceRefresh = req.query.refresh === '1';
    try {
      const catalog = await fetchLiveCatalog(forceRefresh);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        source: catalog.source,
        fetchedAt: catalog.fetchedAt,
        products: catalog.products,
        categories: catalog.categories,
      });
    } catch (err) {
      const errorObj = err as Error;
      console.error('[woocommerce] catalog fetch error:', errorObj.message);
      res.status(502).json({
        ok: false,
        missingCredentials: !getWooCredentials(),
        error: 'Unable to fetch live catalog from WooCommerce right now.',
        products: [],
        categories: [],
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ ok: false, error: 'API route not found' });
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fifty Dollar Shop server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
