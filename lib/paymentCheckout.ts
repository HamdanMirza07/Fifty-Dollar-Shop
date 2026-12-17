import crypto from 'crypto';
import { WOO_FLAT_PRICE_USD } from '../src/utils/wooMapper.ts';
import {
  cancelWooOrder,
  createWooOrder,
  getEffectiveCatalog,
  markWooOrderPaid,
} from './woocommerce.ts';
import {
  addServerOrder,
  findOrderByIdempotencyKey,
  findOrderByWooId,
  getServerStoreSettings,
  markOrderPaidByStripeSession,
  markOrderPaidByWooId,
  type PaymentMethodOption,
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
  firstName?: unknown;
  lastName?: unknown;
  customerName?: unknown;
  email?: unknown;
  phone?: unknown;
  address?: unknown;
  city?: unknown;
  state?: unknown;
  postalCode?: unknown;
  country?: unknown;
  paymentMethod?: unknown;
  idempotencyKey?: unknown;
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
      error: 'STRIPE_SECRET_KEY is not configured in server environment variables.',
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
        error: `Stripe API rejected authentication (HTTP ${response.status}). Check STRIPE_SECRET_KEY.`,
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
  wooOrderId: number;
  websiteRef: string;
  customerEmail: string;
  items: ServerOrderItem[];
  shippingFee: number;
  origin: string;
  idempotencyKey: string;
}): Promise<{ ok: true; sessionId: string; url: string } | { ok: false; error: string }> {
  const stripeKey = (process.env.STRIPE_SECRET_KEY ?? '').trim();
  if (!stripeKey) {
    return {
      ok: false,
      error: 'Online card checkout is temporarily unavailable. Please try again shortly or contact support@fiftydollarshop.com.',
    };
  }

  const orderIdStr = String(params.wooOrderId);
  const form = new URLSearchParams();
  form.set('mode', 'payment');
  form.set('customer_email', params.customerEmail);
  form.set('client_reference_id', orderIdStr);
  form.set('metadata[woo_order_id]', orderIdStr);
  form.set('metadata[website_order_ref]', params.websiteRef);
  form.set('metadata[source]', 'fiftydollarshop.com');
  form.set('payment_intent_data[metadata][woo_order_id]', orderIdStr);
  form.set('payment_intent_data[metadata][website_order_ref]', params.websiteRef);
  form.set('payment_intent_data[metadata][source]', 'fiftydollarshop.com');
  form.set(
    'success_url',
    `${params.origin}/checkout?checkout=success&session_id={CHECKOUT_SESSION_ID}&order=${encodeURIComponent(orderIdStr)}`
  );
  form.set(
    'cancel_url',
    `${params.origin}/checkout?checkout=cancelled&order=${encodeURIComponent(orderIdStr)}`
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
        'Idempotency-Key': `fds_stripe_${params.idempotencyKey}`.slice(0, 250),
      },
      body: form.toString(),
    });

    if (!response.ok) {
      let msg = `Stripe Checkout error (HTTP ${response.status})`;
      try {
        const errBody = (await response.json()) as { error?: { message?: string } };
        if (errBody?.error?.message) {
          msg = errBody.error.message;
        }
      } catch {
        // Ignore parse error
      }
      console.error('[stripe] createStripeCheckoutSession failed:', msg);
      return { ok: false, error: msg };
    }

    const session = (await response.json()) as { id?: string; url?: string };
    if (session?.id && session?.url) {
      return { ok: true, sessionId: session.id, url: session.url };
    }
    return { ok: false, error: 'Stripe returned an incomplete checkout session.' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error';
    console.error('[stripe] createStripeCheckoutSession exception:', msg);
    return { ok: false, error: 'Unable to reach Stripe payment servers right now.' };
  }
}

export async function verifyStripeCheckoutSession(sessionId: string): Promise<{
  ok: boolean;
  paid: boolean;
  orderNumber?: string;
  wooOrderId?: number;
  order?: ServerOrderRecord;
}> {
  const stripeKey = (process.env.STRIPE_SECRET_KEY ?? '').trim();
  const cleanSessionId = sanitizeText(sessionId, 160);
  if (!stripeKey || !/^cs_[A-Za-z0-9_]+$/.test(cleanSessionId)) {
    return { ok: false, paid: false };
  }

  try {
    const response = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(cleanSessionId)}?expand[]=line_items`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
        },
      }
    );
    if (!response.ok) return { ok: false, paid: false };

    const session = (await response.json()) as {
      id?: string;
      payment_status?: string;
      payment_intent?: string;
      client_reference_id?: string;
      customer_email?: string;
      customer_details?: {
        email?: string;
        name?: string;
        phone?: string;
        address?: {
          line1?: string;
          city?: string;
          state?: string;
          postal_code?: string;
          country?: string;
        };
      };
      metadata?: Record<string, string>;
      amount_total?: number;
      line_items?: {
        data?: Array<{
          description?: string;
          quantity?: number;
          amount_total?: number;
        }>;
      };
    };

    const isPaid = session?.payment_status === 'paid';
    const wooOrderIdNum = Number(
      session?.metadata?.woo_order_id || session?.client_reference_id || 0
    );
    const validWooId =
      Number.isFinite(wooOrderIdNum) && wooOrderIdNum > 0 ? wooOrderIdNum : undefined;

    if (isPaid && validWooId) {
      await markWooOrderPaid(
        validWooId,
        typeof session.payment_intent === 'string' ? session.payment_intent : cleanSessionId
      );
    }

    let orderRecord = isPaid
      ? markOrderPaidByStripeSession(cleanSessionId) ||
        (validWooId ? markOrderPaidByWooId(validWooId) : null)
      : validWooId
        ? findOrderByWooId(validWooId)
        : null;

    // Cross-instance serverless fallback: build confirmation receipt using Stripe session + Woo Order ID
    if (isPaid && !orderRecord && validWooId) {
      const shippingTotal = (session.line_items?.data ?? [])
        .filter((li) => /shipping/i.test(li.description ?? ''))
        .reduce((sum, li) => sum + (Number(li.amount_total) || 0) / 100, 0);
      const totalAmount = (Number(session.amount_total) || 0) / 100;
      const subtotalAmount = Math.max(0, totalAmount - shippingTotal);
      const productLineItems = (session.line_items?.data ?? []).filter(
        (li) => !/shipping/i.test(li.description ?? '')
      );
      const addr = session.customer_details?.address;
      const addressSummary = [addr?.line1, addr?.city, addr?.state, addr?.postal_code, addr?.country]
        .filter(Boolean)
        .join(', ');

      orderRecord = {
        orderNumber: String(validWooId),
        websiteRef: session.metadata?.website_order_ref,
        placedAt: new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
        createdAtIso: new Date().toISOString(),
        customerName: session.customer_details?.name || 'Valued Customer',
        email: session.customer_details?.email || session.customer_email || '',
        phone: session.customer_details?.phone || '',
        addressSummary: addressSummary || 'Verified Stripe Shipping Address',
        paymentMethod: 'Stripe',
        paymentStatus: 'Paid',
        status: 'Processing',
        items: productLineItems.map((li, idx) => ({
          productId: `stripe-li-${idx}`,
          slug: 'shop',
          sku: `WC-${validWooId}`,
          name: li.description || 'Studio Edition',
          category: 'Studio Drop',
          price: WOO_FLAT_PRICE_USD,
          compareAtPrice: WOO_FLAT_PRICE_USD,
          image: '',
          variantId: 'verified',
          variantName: 'Verified Edition',
          quantity: Number(li.quantity) || 1,
        })),
        subtotal: subtotalAmount,
        shippingFee: shippingTotal,
        total: totalAmount,
        wooOrderId: validWooId,
        stripeSessionId: cleanSessionId,
      };
    }

    return {
      ok: true,
      paid: isPaid,
      orderNumber: validWooId ? String(validWooId) : session.client_reference_id,
      wooOrderId: validWooId,
      order: orderRecord ?? undefined,
    };
  } catch (err) {
    console.error(
      '[stripe] verifyStripeCheckoutSession error:',
      err instanceof Error ? err.message : 'Unknown error'
    );
    return { ok: false, paid: false };
  }
}

export async function cancelPendingOrderOnStripeAbort(wooOrderIdRaw: string): Promise<boolean> {
  const wooOrderId = Number(wooOrderIdRaw);
  if (!Number.isFinite(wooOrderId) || wooOrderId <= 0) return false;
  const existing = findOrderByWooId(wooOrderId);
  if (existing && existing.paymentStatus === 'Paid') return false;
  return cancelWooOrder(wooOrderId);
}

function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  secret: string
): boolean {
  const parts = signatureHeader.split(',').map((p) => p.trim());
  let timestamp = '';
  const signatures: string[] = [];

  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key === 't') timestamp = val;
    if (key === 'v1') signatures.push(val);
  }

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || signatures.length === 0) {
    return false;
  }

  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - tsNum);
  if (ageSec > 300) {
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(signedPayload, 'utf8')
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSig, 'hex');
  return signatures.some((sig) => {
    try {
      const providedBuf = Buffer.from(sig, 'hex');
      return (
        providedBuf.length === expectedBuf.length &&
        crypto.timingSafeEqual(providedBuf, expectedBuf)
      );
    } catch {
      return false;
    }
  });
}

export async function processStripeWebhookEvent(
  rawBodyBuffer: Buffer,
  signatureHeader: string | undefined
): Promise<{ ok: boolean; statusCode: number; message: string }> {
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET ?? '').trim();
  if (!webhookSecret) {
    console.error('[stripe-webhook] STRIPE_WEBHOOK_SECRET is not configured.');
    return {
      ok: false,
      statusCode: 503,
      message: 'Stripe webhook secret is not configured on server.',
    };
  }

  if (!signatureHeader || !rawBodyBuffer?.length) {
    return {
      ok: false,
      statusCode: 400,
      message: 'Missing Stripe-Signature header or request payload.',
    };
  }

  const rawText = rawBodyBuffer.toString('utf8');
  if (!verifyStripeWebhookSignature(rawText, signatureHeader, webhookSecret)) {
    return {
      ok: false,
      statusCode: 400,
      message: 'Invalid Stripe webhook signature.',
    };
  }

  let event: {
    id?: string;
    type?: string;
    data?: {
      object?: {
        id?: string;
        payment_status?: string;
        payment_intent?: string;
        client_reference_id?: string;
        metadata?: Record<string, string>;
      };
    };
  };

  try {
    event = JSON.parse(rawText);
  } catch {
    return { ok: false, statusCode: 400, message: 'Invalid JSON webhook body.' };
  }

  const eventType = event?.type ?? '';
  const obj = event?.data?.object;

  if (
    eventType === 'checkout.session.completed' ||
    eventType === 'checkout.session.async_payment_succeeded'
  ) {
    const wooOrderId = Number(obj?.metadata?.woo_order_id || obj?.client_reference_id || 0);
    const isPaid =
      eventType === 'checkout.session.async_payment_succeeded' ||
      obj?.payment_status === 'paid';

    if (isPaid && Number.isFinite(wooOrderId) && wooOrderId > 0) {
      const txId = String(obj?.payment_intent || obj?.id || '');
      const wooUpdate = await markWooOrderPaid(wooOrderId, txId);
      if (obj?.id) markOrderPaidByStripeSession(String(obj.id));
      markOrderPaidByWooId(wooOrderId);
      if (!wooUpdate.ok) {
        console.error(
          `[stripe-webhook] Failed to update WooCommerce order #${wooOrderId}: ${wooUpdate.error}`
        );
        return {
          ok: false,
          statusCode: 502,
          message: `Failed to mark WooCommerce order #${wooOrderId} paid.`,
        };
      }
      return {
        ok: true,
        statusCode: 200,
        message: `WooCommerce order #${wooOrderId} marked paid/processing.`,
      };
    }
  } else if (eventType === 'payment_intent.succeeded') {
    const wooOrderId = Number(obj?.metadata?.woo_order_id || 0);
    if (Number.isFinite(wooOrderId) && wooOrderId > 0) {
      const wooUpdate = await markWooOrderPaid(wooOrderId, String(obj?.id || ''));
      markOrderPaidByWooId(wooOrderId);
      if (!wooUpdate.ok) {
        return {
          ok: false,
          statusCode: 502,
          message: `Failed to update WooCommerce order #${wooOrderId}.`,
        };
      }
      return {
        ok: true,
        statusCode: 200,
        message: `WooCommerce order #${wooOrderId} marked paid/processing via payment_intent.`,
      };
    }
  }

  return { ok: true, statusCode: 200, message: `Ignored event type: ${eventType}` };
}

export async function processServerCheckout(
  rawBody: unknown,
  originHeader: string | undefined
): Promise<
  | {
      ok: true;
      order: ServerOrderRecord;
      checkoutUrl?: string;
      mode: 'stripe';
    }
  | { ok: false; statusCode: number; error: string }
> {
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as CheckoutRequestBody;
  const settings = getServerStoreSettings();

  const rawFirstName = sanitizeText(body.firstName, 60);
  const rawLastName = sanitizeText(body.lastName, 60);
  const rawFullName = sanitizeText(body.customerName, 100);

  let firstName = rawFirstName;
  let lastName = rawLastName;
  if (!firstName && rawFullName) {
    const parts = rawFullName.split(/\s+/);
    firstName = parts[0] || '';
    lastName = parts.slice(1).join(' ');
  }
  const customerName = rawFullName || `${firstName} ${lastName}`.trim();

  const email = sanitizeText(body.email, 160).toLowerCase();
  const phone = sanitizeText(body.phone, 40);
  const address = sanitizeText(body.address, 180);
  const city = sanitizeText(body.city, 80);
  const state = sanitizeText(body.state, 60);
  const postalCode = sanitizeText(body.postalCode, 30);
  const countryRaw = sanitizeText(body.country, 10).toUpperCase() || 'US';
  const country = /^[A-Z]{2}$/.test(countryRaw) ? countryRaw : 'US';

  if (
    firstName.length < 1 ||
    customerName.length < 2 ||
    !isValidEmail(email) ||
    phone.length < 5 ||
    address.length < 4 ||
    city.length < 2 ||
    state.length < 2 ||
    postalCode.length < 2
  ) {
    return {
      ok: false,
      statusCode: 400,
      error:
        'Please complete all required billing & shipping fields (including state, postal code, and country).',
    };
  }

  const rawPaymentMethod = body.paymentMethod === 'Card' ? 'Stripe' : body.paymentMethod;
  const paymentMethod: PaymentMethodOption =
    rawPaymentMethod === 'Stripe' ? 'Stripe' : 'Stripe';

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

  const stripeKey = (process.env.STRIPE_SECRET_KEY ?? '').trim();
  if (!stripeKey) {
    return {
      ok: false,
      statusCode: 503,
      error:
        'Stripe card checkout is not active yet because STRIPE_SECRET_KEY is not configured on the server.',
    };
  }

  const rawIdem = sanitizeText(body.idempotencyKey, 120);
  const idempotencyKey =
    rawIdem.length >= 8
      ? rawIdem
      : crypto
          .createHash('sha256')
          .update(
            JSON.stringify({
              email,
              address,
              city,
              state,
              postalCode,
              country,
              items: body.items,
              bucket: Math.floor(Date.now() / 60_000),
            })
          )
          .digest('hex')
          .slice(0, 32);

  // Server-side idempotency guard: return existing pending order if same checkout is retried
  const existingOrder = findOrderByIdempotencyKey(idempotencyKey);
  if (existingOrder) {
    if (existingOrder.stripeCheckoutUrl && existingOrder.wooOrderId) {
      return {
        ok: true,
        order: existingOrder,
        checkoutUrl: existingOrder.stripeCheckoutUrl,
        mode: 'stripe',
      };
    }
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
    if (!liveProduct || typeof liveProduct.wooId !== 'number' || liveProduct.wooId <= 0) {
      return {
        ok: false,
        statusCode: 400,
        error: 'One or more products in your bag could not be matched to a live WooCommerce product ID.',
      };
    }

    const variantId = sanitizeText(rawItem?.variantId, 80) || 'standard';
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

    wooLineItems.push({
      product_id: liveProduct.wooId,
      ...(matchedVariant?.wooVariationId ? { variation_id: matchedVariant.wooVariationId } : {}),
      quantity: qty,
    });
  }

  // Server-enforced flat $50 pricing & shipping calculation (>= $100 free, else $8)
  const subtotal = verifiedItems.reduce(
    (sum, item) => sum + WOO_FLAT_PRICE_USD * item.quantity,
    0
  );
  const shippingFee =
    subtotal === 0 || subtotal >= settings.freeShippingThreshold
      ? 0
      : settings.flatShippingFee;
  const total = subtotal + shippingFee;

  const websiteRef = `FDS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const placedAt = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  // 1) Create WooCommerce Order FIRST (set_paid: false, status: pending) with 1x server retry
  const wooSync = await createWooOrder({
    firstName,
    lastName: lastName || firstName,
    email,
    phone,
    address,
    city,
    state,
    postalCode,
    country,
    paymentMethodId: 'stripe',
    paymentMethodTitle: settings.cardProviderLabel || 'Stripe (Credit / Debit Card)',
    setPaid: false,
    lineItems: wooLineItems,
    shippingTotal: shippingFee,
    orderNumberRef: websiteRef,
    idempotencyKey,
  });

  // Rule: Never show "order placed" or charge card if WooCommerce order was not created
  if (!wooSync.synced || !wooSync.wooOrderId) {
    return {
      ok: false,
      statusCode: 502,
      error:
        wooSync.error ||
        'We could not create your order in the store system right now. Your card was not charged—please try again.',
    };
  }

  // 2) Create Stripe Checkout Session referencing the exact WooCommerce order ID
  const safeOrigin = getSafeReturnOrigin(originHeader);
  const stripeSession = await createStripeCheckoutSession({
    wooOrderId: wooSync.wooOrderId,
    websiteRef,
    customerEmail: email,
    items: verifiedItems,
    shippingFee,
    origin: safeOrigin,
    idempotencyKey,
  });

  if (!stripeSession.ok) {
    // Roll back pending Woo order cleanly if Stripe Checkout Session could not be opened
    await cancelWooOrder(wooSync.wooOrderId);
    return {
      ok: false,
      statusCode: 502,
      error: `Unable to start Stripe card checkout: ${stripeSession.error}`,
    };
  }

  const orderNumber = String(wooSync.wooOrderId);
  const order: ServerOrderRecord = {
    orderNumber,
    websiteRef,
    idempotencyKey,
    placedAt,
    createdAtIso: new Date().toISOString(),
    customerName,
    email,
    phone,
    addressSummary: `${address}, ${city}, ${state} ${postalCode}, ${country}`,
    paymentMethod: 'Stripe',
    paymentStatus: 'Pending Stripe',
    status: 'Processing',
    items: verifiedItems,
    subtotal,
    shippingFee,
    total,
    wooOrderId: wooSync.wooOrderId,
    stripeSessionId: stripeSession.sessionId,
    stripeCheckoutUrl: stripeSession.url,
  };

  addServerOrder(order);

  return {
    ok: true,
    order,
    checkoutUrl: stripeSession.url,
    mode: 'stripe',
  };
}
