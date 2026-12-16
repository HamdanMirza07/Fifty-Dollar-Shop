import type { CategoryDefinition, Product } from '../src/data/products.ts';
import {
  applyCatalogOverrides,
  type CatalogOverrides,
} from '../src/utils/catalogMerge.ts';
import { getServerCatalogOverrides } from './storeState.ts';
import {
  mapWooRawPayload,
  type WcCategoryRaw,
  type WcProductRaw,
} from '../src/utils/wooMapper.ts';

export const WOO_BASE_URL =
  'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-json/wc/v3/';
export const WOO_STORE_BASE_URL =
  'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-json/wc/store/v1/';

const CACHE_TTL_MS = 30_000;

export interface CachedCatalogPayload {
  fetchedAt: number;
  source: 'wc-v3' | 'wc-store-v1';
  products: Product[];
  categories: CategoryDefinition[];
}

let catalogCache: CachedCatalogPayload | null = null;

export function getWooCredentials(): { key: string; secret: string } | null {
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

  let response = await fetch(baseUrl.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Basic ${basicToken}`,
      Accept: 'application/json',
      'User-Agent': 'FiftyDollarShop-Storefront/1.0',
    },
  });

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

export async function fetchLiveWooCatalog(
  forceRefresh = false
): Promise<CachedCatalogPayload> {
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

  const { products, categories } = mapWooRawPayload(rawCategories, rawProducts);

  const payload: CachedCatalogPayload = {
    fetchedAt: now,
    source,
    products,
    categories,
  };
  catalogCache = payload;
  return payload;
}

export async function getEffectiveCatalog(forceRefresh = false): Promise<
  CachedCatalogPayload & { overrides: CatalogOverrides }
> {
  const base = await fetchLiveWooCatalog(forceRefresh);
  const overrides = getServerCatalogOverrides();
  const merged = applyCatalogOverrides(base.products, base.categories, overrides);
  return {
    ...base,
    products: merged.products,
    categories: merged.categories,
    overrides,
  };
}

export interface WooOrderCreateInput {
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  paymentMethodTitle: string;
  paymentMethodId: string;
  setPaid: boolean;
  lineItems: Array<{ product_id: number; variation_id?: number; quantity: number }>;
  shippingTotal: number;
  orderNumberRef: string;
}

export async function createWooOrder(
  input: WooOrderCreateInput
): Promise<{ synced: boolean; wooOrderId?: number }> {
  const creds = getWooCredentials();
  if (!creds || input.lineItems.length === 0) {
    return { synced: false };
  }

  const nameParts = input.customerName.trim().split(/\s+/);
  const firstName = nameParts[0] || 'Customer';
  const lastName = nameParts.slice(1).join(' ') || 'Studio';

  const body = {
    payment_method: input.paymentMethodId,
    payment_method_title: input.paymentMethodTitle,
    set_paid: input.setPaid,
    status: input.setPaid ? 'processing' : 'on-hold',
    billing: {
      first_name: firstName,
      last_name: lastName,
      address_1: input.address,
      city: input.city,
      postcode: input.postalCode,
      country: 'US',
      email: input.email,
      phone: input.phone,
    },
    shipping: {
      first_name: firstName,
      last_name: lastName,
      address_1: input.address,
      city: input.city,
      postcode: input.postalCode,
      country: 'US',
    },
    line_items: input.lineItems,
    shipping_lines:
      input.shippingTotal > 0
        ? [
            {
              method_id: 'flat_rate',
              method_title: 'Express Shipping',
              total: input.shippingTotal.toFixed(2),
            },
          ]
        : [
            {
              method_id: 'free_shipping',
              method_title: 'Free Express Shipping',
              total: '0.00',
            },
          ],
    customer_note: `Fifty Dollar Shop Reference: ${input.orderNumberRef}`,
  };

  try {
    const url = new URL('orders', WOO_BASE_URL);
    const basicToken = Buffer.from(`${creds.key}:${creds.secret}`).toString('base64');
    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'FiftyDollarShop-Storefront/1.0',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      return { synced: false };
    }
    const created = (await response.json()) as { id?: number };
    return {
      synced: true,
      wooOrderId: typeof created?.id === 'number' ? created.id : undefined,
    };
  } catch {
    return { synced: false };
  }
}

