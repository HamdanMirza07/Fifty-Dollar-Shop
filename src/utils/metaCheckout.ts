import type { Product } from '../data/products';

export interface MetaCheckoutParsedItem {
  product: Product;
  quantity: number;
  matchedToken: string;
}

export interface MetaCheckoutParseResult {
  hasMetaParams: boolean;
  matched: MetaCheckoutParsedItem[];
  unmatchedTokens: string[];
  coupon?: string;
  cartOrigin?: string;
}

function clampQuantity(raw: string | undefined): number {
  if (!raw) return 1;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(20, parsed);
}

/**
 * Parses Meta Commerce Manager / Meta Shops Checkout URL parameters.
 * Supported query formats:
 * - ?products=SKU1:2,SKU2:1
 * - ?products=SKU1:2:50.00,SKU2:1
 * - ?products=SKU1,SKU2 (defaults quantity to 1)
 * - ?id=SKU1&qty=2 or ?product_id=SKU1&quantity=2
 */
export function parseMetaCheckoutQuery(
  search: string,
  catalog: Product[]
): MetaCheckoutParseResult {
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);

  const rawProductsAll = params.getAll('products').filter((v) => v.trim().length > 0);
  const singleId = (params.get('id') ?? params.get('product_id') ?? '').trim();
  const singleQty = (params.get('qty') ?? params.get('quantity') ?? '1').trim();
  const couponRaw = (params.get('coupon') ?? params.get('promo') ?? '').trim();
  const cartOriginRaw = (params.get('cart_origin') ?? params.get('utm_source') ?? '').trim();

  const hasMetaParams = rawProductsAll.length > 0 || singleId.length > 0;
  if (!hasMetaParams) {
    return {
      hasMetaParams: false,
      matched: [],
      unmatchedTokens: [],
      coupon: couponRaw || undefined,
      cartOrigin: cartOriginRaw || undefined,
    };
  }

  const lookup = new Map<string, Product>();
  for (const p of catalog) {
    const keys = [
      p.sku,
      p.id,
      typeof p.wooId === 'number' && p.wooId > 0 ? String(p.wooId) : '',
      typeof p.wooId === 'number' && p.wooId > 0 ? `wc-${p.wooId}` : '',
      p.slug,
    ];
    for (const k of keys) {
      const clean = k.trim().toLowerCase();
      if (clean && !lookup.has(clean)) {
        lookup.set(clean, p);
      }
    }
  }

  const requestedPairs: Array<{ token: string; qty: number }> = [];

  for (const rawBlock of rawProductsAll) {
    const segments = rawBlock
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const segment of segments) {
      const parts = segment.split(':').map((part) => part.trim());
      const token = parts[0];
      if (!token) continue;
      const qty = clampQuantity(parts[1]);
      requestedPairs.push({ token: token.slice(0, 120), qty });
    }
  }

  if (requestedPairs.length === 0 && singleId) {
    requestedPairs.push({
      token: singleId.slice(0, 120),
      qty: clampQuantity(singleQty),
    });
  }

  const mergedByProductId = new Map<string, MetaCheckoutParsedItem>();
  const unmatchedTokens: string[] = [];

  for (const pair of requestedPairs) {
    const product = lookup.get(pair.token.toLowerCase());
    if (!product) {
      if (!unmatchedTokens.includes(pair.token)) {
        unmatchedTokens.push(pair.token);
      }
      continue;
    }

    const existing = mergedByProductId.get(product.id);
    if (existing) {
      existing.quantity = Math.min(20, existing.quantity + pair.qty);
    } else {
      mergedByProductId.set(product.id, {
        product,
        quantity: pair.qty,
        matchedToken: pair.token,
      });
    }
  }

  return {
    hasMetaParams: true,
    matched: Array.from(mergedByProductId.values()),
    unmatchedTokens,
    coupon: couponRaw || undefined,
    cartOrigin: cartOriginRaw || undefined,
  };
}
