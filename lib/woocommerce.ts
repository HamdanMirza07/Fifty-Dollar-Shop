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
  type WcProductVariationRaw,
} from '../src/utils/wooMapper.ts';

export const WOO_BASE_URL =
  'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-json/wc/v3/';
export const WOO_STORE_BASE_URL =
  'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-json/wc/store/v1/';

const CACHE_TTL_MS = 300_000;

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

async function fetchWooRequest(
  endpoint: string,
  method: 'GET' | 'POST' | 'PUT',
  creds: { key: string; secret: string },
  options: {
    params?: Record<string, string | number>;
    body?: unknown;
  } = {}
): Promise<Response> {
  const cleanEndpoint = endpoint.replace(/^\/+/, '');
  const baseUrl = new URL(cleanEndpoint, WOO_BASE_URL);
  if (options.params) {
    for (const [k, v] of Object.entries(options.params)) {
      baseUrl.searchParams.set(k, String(v));
    }
  }

  const basicToken = Buffer.from(`${creds.key}:${creds.secret}`).toString('base64');
  const payloadStr = options.body !== undefined ? JSON.stringify(options.body) : undefined;

  const headers: Record<string, string> = {
    Authorization: `Basic ${basicToken}`,
    Accept: 'application/json',
    'User-Agent': 'FiftyDollarShop-Storefront/1.0',
  };
  if (payloadStr !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response = await fetch(baseUrl.toString(), {
    method,
    headers,
    ...(payloadStr !== undefined ? { body: payloadStr } : {}),
  });

  if (response.status === 401 || response.status === 403) {
    const queryAuthUrl = new URL(baseUrl.toString());
    queryAuthUrl.searchParams.set('consumer_key', creds.key);
    queryAuthUrl.searchParams.set('consumer_secret', creds.secret);
    const fallbackHeaders: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': 'FiftyDollarShop-Storefront/1.0',
    };
    if (payloadStr !== undefined) {
      fallbackHeaders['Content-Type'] = 'application/json';
    }
    response = await fetch(queryAuthUrl.toString(), {
      method,
      headers: fallbackHeaders,
      ...(payloadStr !== undefined ? { body: payloadStr } : {}),
    });
  }

  return response;
}

async function fetchWooPage<T>(
  endpoint: string,
  params: Record<string, string | number>,
  creds: { key: string; secret: string }
): Promise<{ data: T; totalPages: number }> {
  const response = await fetchWooRequest(endpoint, 'GET', creds, { params });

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
      const [cats, prods, storeProds] = await Promise.all([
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
        fetchPaginated(
          (page) =>
            fetchPublicStorePage<WcProductRaw[]>('products', {
              per_page: 100,
              page,
            }),
          20
        ).catch(() => [] as WcProductRaw[]),
      ]);

      // Enrich wc/v3 products (which return numeric variation IDs) with exact attribute objects from wc/store/v1
      const storeVariationsById = new Map<number, Array<WcProductVariationRaw | number>>();
      for (const sp of storeProds) {
        if (typeof sp.id === 'number' && Array.isArray(sp.variations)) {
          storeVariationsById.set(sp.id, sp.variations);
        }
      }

      rawCategories = cats;
      rawProducts = prods.map((p) => {
        const richVariations = storeVariationsById.get(p.id);
        if (richVariations && richVariations.length > 0) {
          return { ...p, variations: richVariations };
        }
        return p;
      });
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
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  paymentMethodTitle: string;
  paymentMethodId: string;
  setPaid: boolean;
  lineItems: Array<{ product_id: number; variation_id?: number; quantity: number }>;
  shippingTotal: number;
  orderNumberRef: string;
  idempotencyKey: string;
}

interface WooOrderSummaryRaw {
  id?: number;
  status?: string;
  meta_data?: Array<{ key?: string; value?: unknown }>;
}

async function findExistingWooOrderByIdempotencyKey(
  idempotencyKey: string,
  creds: { key: string; secret: string }
): Promise<number | undefined> {
  if (!idempotencyKey) return undefined;
  try {
    const response = await fetchWooRequest('orders', 'GET', creds, {
      params: { per_page: 15, orderby: 'date', order: 'desc' },
    });
    if (!response.ok) return undefined;
    const recentOrders = (await response.json()) as WooOrderSummaryRaw[];
    if (!Array.isArray(recentOrders)) return undefined;
    for (const o of recentOrders) {
      if (
        typeof o.id === 'number' &&
        Array.isArray(o.meta_data) &&
        o.meta_data.some(
          (m) => m?.key === 'idempotency_key' && String(m?.value ?? '') === idempotencyKey
        )
      ) {
        return o.id;
      }
    }
  } catch {
    // Non-fatal check
  }
  return undefined;
}

export async function createWooOrder(
  input: WooOrderCreateInput
): Promise<{ synced: boolean; wooOrderId?: number; error?: string }> {
  const creds = getWooCredentials();
  if (!creds) {
    console.error('[woocommerce] Missing WOOCOMMERCE_API_KEY / WOOCOMMERCE_API_SECRET env vars.');
    return {
      synced: false,
      error: 'Store order sync credentials are not configured on the server.',
    };
  }

  if (input.lineItems.length === 0) {
    return {
      synced: false,
      error: 'No valid WooCommerce line items found for this order.',
    };
  }

  const firstName = input.firstName.trim() || 'Customer';
  const lastName = input.lastName.trim() || 'Customer';
  const country = (input.country || 'US').trim().toUpperCase().slice(0, 2) || 'US';

  const body = {
    payment_method: input.paymentMethodId,
    payment_method_title: input.paymentMethodTitle,
    set_paid: input.setPaid,
    status: input.setPaid ? 'processing' : 'pending',
    billing: {
      first_name: firstName,
      last_name: lastName,
      address_1: input.address,
      city: input.city,
      state: input.state,
      postcode: input.postalCode,
      country,
      email: input.email,
      phone: input.phone,
    },
    shipping: {
      first_name: firstName,
      last_name: lastName,
      address_1: input.address,
      city: input.city,
      state: input.state,
      postcode: input.postalCode,
      country,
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
    customer_note: `Source: fiftydollarshop.com | Website Ref: ${input.orderNumberRef}`,
    meta_data: [
      { key: 'source', value: 'fiftydollarshop.com' },
      { key: 'website_order_ref', value: input.orderNumberRef },
      { key: 'idempotency_key', value: input.idempotencyKey },
    ],
  };

  let lastError = 'Unable to create order in WooCommerce.';

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      if (attempt === 2) {
        const alreadyCreatedId = await findExistingWooOrderByIdempotencyKey(
          input.idempotencyKey,
          creds
        );
        if (alreadyCreatedId) {
          console.info(
            `[woocommerce] Idempotent recovery matched existing WooCommerce order #${alreadyCreatedId}`
          );
          return { synced: true, wooOrderId: alreadyCreatedId };
        }
        await new Promise((resolve) => setTimeout(resolve, 400));
      }

      const response = await fetchWooRequest('orders', 'POST', creds, { body });
      if (response.ok) {
        const created = (await response.json()) as { id?: number };
        if (typeof created?.id === 'number' && created.id > 0) {
          return { synced: true, wooOrderId: created.id };
        }
        lastError = 'WooCommerce returned an empty order ID.';
        console.error('[woocommerce] createWooOrder invalid response:', lastError);
        continue;
      }

      let errDetail = '';
      try {
        const errJson = (await response.json()) as { message?: string; code?: string };
        errDetail = errJson?.message ? ` (${errJson.message})` : '';
      } catch {
        // Ignore parse error
      }
      lastError = `WooCommerce rejected order with HTTP ${response.status}${errDetail}`;
      console.error(`[woocommerce] createWooOrder attempt ${attempt} failed:`, lastError);

      // Do not retry on hard 400 validation errors
      if (response.status >= 400 && response.status < 500 && response.status !== 408 && response.status !== 429) {
        break;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      lastError = `WooCommerce connection failed: ${msg}`;
      console.error(`[woocommerce] createWooOrder attempt ${attempt} exception:`, lastError);
    }
  }

  return { synced: false, error: lastError };
}

export async function markWooOrderPaid(
  wooOrderId: number,
  transactionId?: string
): Promise<{ ok: boolean; error?: string }> {
  const creds = getWooCredentials();
  if (!creds || !Number.isFinite(wooOrderId) || wooOrderId <= 0) {
    return { ok: false, error: 'Missing WooCommerce credentials or invalid order ID.' };
  }

  const body: Record<string, unknown> = {
    set_paid: true,
    status: 'processing',
  };
  if (transactionId && transactionId.trim()) {
    body.transaction_id = transactionId.trim().slice(0, 120);
  }

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetchWooRequest(`orders/${wooOrderId}`, 'PUT', creds, { body });
      if (response.ok) {
        return { ok: true };
      }
      console.error(
        `[woocommerce] markWooOrderPaid(${wooOrderId}) attempt ${attempt} failed: HTTP ${response.status}`
      );
      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        return { ok: false, error: `HTTP ${response.status}` };
      }
    } catch (err) {
      console.error(
        `[woocommerce] markWooOrderPaid(${wooOrderId}) attempt ${attempt} exception:`,
        err instanceof Error ? err.message : 'Network error'
      );
    }
    if (attempt === 1) {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }

  return { ok: false, error: 'Failed to update WooCommerce order status to processing.' };
}

export async function cancelWooOrder(wooOrderId: number): Promise<boolean> {
  const creds = getWooCredentials();
  if (!creds || !Number.isFinite(wooOrderId) || wooOrderId <= 0) {
    return false;
  }
  try {
    const response = await fetchWooRequest(`orders/${wooOrderId}`, 'PUT', creds, {
      body: { status: 'cancelled' },
    });
    return response.ok;
  } catch {
    return false;
  }
}
