import crypto from 'crypto';
import { WOO_FLAT_PRICE_USD } from '../src/utils/wooMapper.ts';
import { getEffectiveCatalog, createWooOrder } from './woocommerce.ts';
import {
  addServerOrder,
  getServerStoreSettings,
  markOrderPaidByStripeSession,
  type PaymentMethodOption,
  type PaymentStatus,
  type ServerOrderItem,
  type ServerOrderRecord,
} from './storeState.ts';
import { isValidEmail, sanitizeText } from './security.ts';

interface CheckoutRequestItem {
  productId?: unknown;
  variantId?: unknown;
  variantName?: unknown;
  quantity?: unknown;
}

interface CheckoutRequestBody {
  customerName?: unknown;
  email?: unknown;
  phone?: unknown;
  address?: unknown;
  city?: unknown;
  postalCode?: unknown;
  paymentMethod?: unknown;
  items?: unknown;
}

function getSafeReturnOrigin(candidateOrigin: string | undefined): string {
  const candidates = [candidateOrigin, process.env.APP_URL];
  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Try next
    }
  }
  return 'http://localhost:3000';
}

export async function verifyStripeSecretConnection(): Promise<{
  connected: boolean;
  livemode?: boolean;
  currency?: string;
  error?: string;
}> {
  const stripeKey = (process.env.STRIPE_SECRET_KEY ?? '').trim();
  if (!stripeKey) {
    return {
      connected: false,
      error: 'STRIPE_SECRET_KEY is not configured in server Secrets.',
    };
  }

  try {
    const response = await fetch('https://api.stripe.com/v1/balance', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
      },
    });
    if (!response.ok) {
      return {
        connected: false,
        error: `Stripe API rejected authentication (HTTP ${response.status}). Check STRIPE_SECRET_KEY in Secrets.`,
      };
    }
    const payload = (await response.json()) as {
      livemode?: boolean;
      available?: Array<{ currency?: string }>;
    };
    return {
      connected: true,
      livemode: Boolean(payload?.livemode),
      currency: payload?.available?.[0]?.currency?.toUpperCase() ?? 'USD',
    };
  } catch {
    return {
      connected: false,
      error: 'Unable to reach Stripe API servers right now.',
    };
  }
}

async function createStripeCheckoutSession(params: {
  orderNumber: string;
  customerEmail: string;
  items: ServerOrderItem[];
  shippingFee: number;
  origin: string;
}): Promise<{ sessionId: string; url: string } | null> {
  const stripeKey = (process.env.STRIPE_SECRET_KEY ?? '').trim();
  if (!stripeKey) return null;

  const form = new URLSearchParams();
  form.set('mode', 'payment');
  form.set('customer_email', params.customerEmail);
  form.set('client_reference_id', params.orderNumber);
  form.set(
    'success_url',
    `${params.origin}/shop?checkout=success&session_id={CHECKOUT_SESSION_ID}&order=${encodeURIComponent(params.orderNumber)}`
  );
  form.set(
    'cancel_url',
    `${params.origin}/shop?checkout=cancelled&order=${encodeURIComponent(params.orderNumber)}`
  );

  params.items.forEach((item, idx) => {
    form.set(`line_items[${idx}][price_data][currency]`, 'usd');
    form.set(
      `line_items[${idx}][price_data][product_data][name]`,
      `${item.name} (${item.variantName})`
    );
    form.set(
      `line_items[${idx}][price_data][unit_amount]`,
      String(Math.round(WOO_FLAT_PRICE_USD * 100))
    );
    form.set(`line_items[${idx}][quantity]`, String(item.quantity));
  });

  if (params.shippingFee > 0) {
    const shipIdx = params.items.length;
    form.set(`line_items[${shipIdx}][price_data][currency]`, 'usd');
    form.set(
      `line_items[${shipIdx}][price_data][product_data][name]`,
      'Express Studio Shipping'
    );
    form.set(
      `line_items[${shipIdx}][price_data][unit_amount]`,
      String(Math.round(params.shippingFee * 100))
    );
    form.set(`line_items[${shipIdx}][quantity]`, '1');
  }

  try {
    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    if (!response.ok) {
      return null;
    }

    const session = (await response.json()) as { id?: string; url?: string };
    if (session?.id && session?.url) {
      return { sessionId: session.id, url: session.url };
    }
    return null;
  } catch {
    return null;
  }
}

export async function verifyStripeCheckoutSession(sessionId: string): Promise<{
  ok: boolean;
  paid: boolean;
  orderNumber?: string;
  order?: ServerOrderRecord;
}> {
  const stripeKey = (process.env.STRIPE_SECRET_KEY ?? '').trim();
  const cleanSessionId = sanitizeText(sessionId, 160);
  if (!stripeKey || !/^cs_[A-Za-z0-9_]+$/.test(cleanSessionId)) {
    return { ok: false, paid: false };
  }

  try {
    const response = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(cleanSessionId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
        },
      }
    );
    if (!response.ok) return { ok: false, paid: false };
    const session = (await response.json()) as {
      payment_status?: string;
      client_reference_id?: string;
    };
    const isPaid = session?.payment_status === 'paid';
    const paidOrder = isPaid ? markOrderPaidByStripeSession(cleanSessionId) : null;
    return {
      ok: true,
      paid: isPaid,
      orderNumber: session.client_reference_id,
      order: paidOrder ?? undefined,
    };
  } catch {
    return { ok: false, paid: false };
  }
}

export async function processServerCheckout(
  rawBody: unknown,
  originHeader: string | undefined
): Promise<
  | {
      ok: true;
      order: ServerOrderRecord;
      checkoutUrl?: string;
      mode: 'stripe' | 'stripe-link' | 'studio-verified';
    }
  | { ok: false; statusCode: number; error: string }
> {
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as CheckoutRequestBody;
  const settings = getServerStoreSettings();

  const customerName = sanitizeText(body.customerName, 100);
  const email = sanitizeText(body.email, 160).toLowerCase();
  const phone = sanitizeText(body.phone, 40);
  const address = sanitizeText(body.address, 180);
  const city = sanitizeText(body.city, 80);
  const postalCode = sanitizeText(body.postalCode, 30);

  if (
    customerName.length < 2 ||
    !isValidEmail(email) ||
    phone.length < 5 ||
    address.length < 4 ||
    city.length < 2 ||
    postalCode.length < 2
  ) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Please enter valid shipping and contact details.',
    };
  }

  const rawPaymentMethod = body.paymentMethod === 'Card' ? 'Stripe' : body.paymentMethod;
  const paymentMethod = rawPaymentMethod as PaymentMethodOption;
  if (!settings.acceptedPaymentMethods.includes(paymentMethod)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Selected payment method is currently disabled in store settings.',
    };
  }

  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Shopping bag is empty or exceeds single-order item limit.',
    };
  }

  const catalog = await getEffectiveCatalog(false);
  const catalogById = new Map(catalog.products.map((p) => [p.id, p]));

  const verifiedItems: ServerOrderItem[] = [];
  const wooLineItems: Array<{ product_id: number; variation_id?: number; quantity: number }> = [];

  for (const rawItem of body.items as CheckoutRequestItem[]) {
    const productId = sanitizeText(rawItem?.productId, 80);
    const qty = Math.floor(Number(rawItem?.quantity));

    if (!productId || !Number.isFinite(qty) || qty < 1 || qty > 20) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Invalid item quantity detected. Quantities must be between 1 and 20.',
      };
    }

    const liveProduct = catalogById.get(productId);
    if (!liveProduct) {
      return {
        ok: false,
        statusCode: 400,
        error: 'One or more products in your bag could not be verified in the live catalog.',
      };
    }

    const variantId = sanitizeText(rawItem?.variantId, 60) || 'standard';
    const matchedVariant =
      liveProduct.variants.find((v) => v.id === variantId) ?? liveProduct.variants[0];

    verifiedItems.push({
      productId: liveProduct.id,
      wooId: liveProduct.wooId,
      slug: liveProduct.slug,
      sku: liveProduct.sku,
      name: liveProduct.name,
      category: liveProduct.category,
      price: WOO_FLAT_PRICE_USD,
      compareAtPrice: liveProduct.compareAtPrice,
      image: liveProduct.image,
      variantId: matchedVariant?.id ?? 'standard',
      variantName: matchedVariant?.name ?? 'Studio Standard',
      quantity: qty,
    });

    if (typeof liveProduct.wooId === 'number' && liveProduct.wooId > 0) {
      wooLineItems.push({
        product_id: liveProduct.wooId,
        ...(matchedVariant?.wooVariationId ? { variation_id: matchedVariant.wooVariationId } : {}),
        quantity: qty,
      });
    }
  }

  // Server-enforced flat $50 pricing & shipping calculation
  const subtotal = verifiedItems.reduce(
    (sum, item) => sum + WOO_FLAT_PRICE_USD * item.quantity,
    0
  );
  const shippingFee =
    subtotal === 0 || subtotal >= settings.freeShippingThreshold
      ? 0
      : settings.flatShippingFee;
  const total = subtotal + shippingFee;

  const orderNumber = `FDS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const placedAt = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  let paymentStatus: PaymentStatus = 'Awaiting Transfer';
  if (paymentMethod === 'Stripe') {
    paymentStatus = 'Pending Stripe';
  }

  let checkoutUrl: string | undefined;
  let stripeSessionId: string | undefined;
  let mode: 'stripe' | 'stripe-link' | 'studio-verified' = 'studio-verified';

  if (paymentMethod === 'Stripe') {
    const safeOrigin = getSafeReturnOrigin(originHeader);
    const stripeSession = await createStripeCheckoutSession({
      orderNumber,
      customerEmail: email,
      items: verifiedItems,
      shippingFee,
      origin: safeOrigin,
    });
    if (stripeSession) {
      checkoutUrl = stripeSession.url;
      stripeSessionId = stripeSession.sessionId;
      mode = 'stripe';
    } else if (settings.stripePaymentLinkUrl) {
      checkoutUrl = settings.stripePaymentLinkUrl;
      mode = 'stripe-link';
    }
  }

  const wooMethodMap: Record<PaymentMethodOption, { id: string; title: string }> = {
    Stripe: { id: 'stripe', title: settings.cardProviderLabel },
    'Bank Transfer': { id: 'bacs', title: 'Direct Bank Transfer' },
  };

  const wooSync = await createWooOrder({
    customerName,
    email,
    phone,
    address,
    city,
    postalCode,
    paymentMethodId: wooMethodMap[paymentMethod].id,
    paymentMethodTitle: wooMethodMap[paymentMethod].title,
    setPaid: false,
    lineItems: wooLineItems,
    shippingTotal: shippingFee,
    orderNumberRef: orderNumber,
  });

  const order: ServerOrderRecord = {
    orderNumber,
    placedAt,
    createdAtIso: new Date().toISOString(),
    customerName,
    email,
    phone,
    addressSummary: `${address}, ${city} ${postalCode}`,
    paymentMethod,
    paymentStatus,
    status: 'Processing',
    items: verifiedItems,
    subtotal,
    shippingFee,
    total,
    wooOrderId: wooSync.wooOrderId,
    stripeSessionId,
  };

  addServerOrder(order);

  return {
    ok: true,
    order,
    checkoutUrl,
    mode,
  };
}
