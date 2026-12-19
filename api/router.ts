import { handleAdminApi } from '../lib/adminApiHandler.ts';
import { handleCustomerApi } from '../lib/customerApiHandler.ts';
import {
  buildMetaProductXmlFeed,
  syncLiveCatalogToMetaShop,
  verifyMetaCatalogConnection,
} from '../lib/metaCatalog.ts';
import {
  processServerCheckout,
  verifyStripeCheckoutSession,
} from '../lib/paymentCheckout.ts';
import {
  checkRateLimit,
  getEnvSecretStatus,
  getSafeStripePublishableKey,
} from '../lib/security.ts';
import { getBlogImageFetchResult, getPublishedBlogsAsync } from '../lib/firebaseBlogs.ts';
import { getServerStoreSettings } from '../lib/storeState.ts';
import { getEffectiveCatalog, getWooCredentials } from '../lib/woocommerce.ts';

interface ServerlessReq {
  method?: string;
  url?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  json: (body: unknown) => void;
  send: (body: string | Buffer) => void;
}

function getClientIp(req: ServerlessReq): string {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return 'serverless';
}

function resolveRoute(req: ServerlessReq): string {
  const qRoute = req.query?.__route;
  if (typeof qRoute === 'string' && qRoute.trim()) {
    return qRoute.replace(/^\/+|\/+$/g, '');
  }
  if (Array.isArray(qRoute) && qRoute.length > 0) {
    return qRoute.join('/').replace(/^\/+|\/+$/g, '');
  }
  const urlPath = (req.url ?? '').split('?')[0];
  return urlPath.replace(/^\/api\/?/i, '').replace(/^\/+|\/+$/g, '');
}

function resolveRequestOrigin(
  headers?: Record<string, string | string[] | undefined>
): string | undefined {
  const rawOrigin = headers?.origin;
  if (typeof rawOrigin === 'string' && rawOrigin.trim()) {
    return rawOrigin.trim();
  }
  const fwdHost = headers?.['x-forwarded-host'] ?? headers?.host;
  const hostVal = Array.isArray(fwdHost) ? fwdHost[0] : fwdHost;
  if (typeof hostVal === 'string' && /^[A-Za-z0-9.-]+(:[0-9]{1,5})?$/.test(hostVal.trim())) {
    const protoRaw = headers?.['x-forwarded-proto'];
    const protoVal = Array.isArray(protoRaw) ? protoRaw[0] : protoRaw;
    const proto = protoVal === 'http' ? 'http' : 'https';
    return `${proto}://${hostVal.trim()}`;
  }
  return undefined;
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  const route = resolveRoute(req);
  const method = (req.method ?? 'GET').toUpperCase();
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;

  if (route === 'admin' || route.startsWith('admin/')) {
    const subRoute = route === 'admin' ? '' : route.slice('admin/'.length);
    await handleAdminApi(req, res, subRoute);
    return;
  }

  if (route === 'customer' || route.startsWith('customer/')) {
    const subRoute = route === 'customer' ? '' : route.slice('customer/'.length);
    handleCustomerApi(req, res, subRoute);
    return;
  }

  if (route === 'health') {
    const flags = getEnvSecretStatus();
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      ok: true,
      woocommerceConfigured: flags.woocommerceConfigured,
      stripeConfigured: flags.stripeConfigured,
      stripePublishableConfigured: flags.stripePublishableConfigured,
      stripeWebhookConfigured: flags.stripeWebhookConfigured,
      metaConfigured: flags.metaConfigured,
      fallbackStoreApi: true,
    });
    return;
  }

  if (route === 'blogs') {
    const rawImage = req.query?.image;
    const imageId = (Array.isArray(rawImage) ? rawImage[0] : rawImage ?? '').trim();
    if (imageId) {
      const result = await getBlogImageFetchResult(imageId);
      if (!result.ok) {
        res.setHeader('Cache-Control', 'no-store');
        const status = result.reason === 'permission_denied' ? 403 : 404;
        const message =
          result.reason === 'permission_denied'
            ? 'Blog image read denied by Firestore rules (publish allow get on blog_images/{imageId}).'
            : 'Image not found.';
        res.status(status).json({ ok: false, reason: result.reason, error: message });
        return;
      }
      res.setHeader('Content-Type', result.contentType);
      res.setHeader('Content-Length', String(result.buffer.length));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
      res.status(200).send(result.buffer);
      return;
    }
    const bypassCache = req.query?.refresh === '1';
    const { blogs, source } = await getPublishedBlogsAsync({ bypassCache });
    res.setHeader(
      'Cache-Control',
      bypassCache ? 'no-store' : 'public, max-age=30, s-maxage=60, stale-while-revalidate=300'
    );
    res.status(200).json({ ok: true, blogs, source });
    return;
  }

  if (route === 'payment/methods') {
    const settings = getServerStoreSettings();
    const envFlags = getEnvSecretStatus();
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      ok: true,
      settings,
      gatewayStatus: {
        stripeConfigured: envFlags.stripeConfigured,
        stripePublishableConfigured: envFlags.stripePublishableConfigured,
        stripePublishableKey: getSafeStripePublishableKey(),
        stripeWebhookConfigured: envFlags.stripeWebhookConfigured,
        stripeLinkConfigured: Boolean(settings.stripePaymentLinkUrl),
        woocommerceWriteConfigured: envFlags.woocommerceConfigured,
        metaConfigured: envFlags.metaConfigured,
      },
    });
    return;
  }

  if (route === 'woocommerce/catalog') {
    const forceRefresh = req.query?.refresh === '1';
    try {
      const catalog = await getEffectiveCatalog(forceRefresh);
      res.setHeader(
        'Cache-Control',
        forceRefresh ? 'no-store' : 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'
      );
      res.status(200).json({
        ok: true,
        source: catalog.source,
        fetchedAt: catalog.fetchedAt,
        products: catalog.products,
        categories: catalog.categories,
        overrides: catalog.overrides,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error('[woocommerce-serverless] catalog fetch error:', message);
      res.status(502).json({
        ok: false,
        missingCredentials: !getWooCredentials(),
        error: 'Unable to fetch live catalog from WooCommerce right now.',
        products: [],
        categories: [],
      });
    }
    return;
  }

  if (route === 'meta/feed') {
    try {
      const xml = await buildMetaProductXmlFeed();
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.status(200).send(xml);
    } catch {
      res.status(502).json({
        ok: false,
        error: 'Unable to build Meta product feed right now.',
      });
    }
    return;
  }

  if (route === 'meta/verify') {
    res.setHeader('Cache-Control', 'no-store');
    if (method !== 'POST') {
      res.status(405).json({ ok: false, connected: false, error: 'Method not allowed.' });
      return;
    }
    const ip = getClientIp(req);
    if (!checkRateLimit(`meta-verify:${ip}`, 30, 5 * 60_000)) {
      res.status(429).json({
        ok: false,
        connected: false,
        error: 'Too many Meta verification requests. Please wait a minute.',
      });
      return;
    }
    const overrideId = typeof body.catalogId === 'string' ? body.catalogId : undefined;
    const result = await verifyMetaCatalogConnection(overrideId);
    res.status(200).json({ ok: result.connected, ...result });
    return;
  }

  if (route === 'meta/sync') {
    res.setHeader('Cache-Control', 'no-store');
    if (method !== 'POST') {
      res.status(405).json({
        ok: false,
        syncedCount: 0,
        catalogId: '',
        message: 'Method not allowed.',
      });
      return;
    }
    const ip = getClientIp(req);
    if (!checkRateLimit(`meta-sync:${ip}`, 20, 5 * 60_000)) {
      res.status(429).json({
        ok: false,
        syncedCount: 0,
        catalogId: '',
        message: 'Too many Meta sync requests. Please wait a minute and try again.',
      });
      return;
    }
    const catalogId = typeof body.catalogId === 'string' ? body.catalogId : undefined;
    const domain = typeof body.domain === 'string' ? body.domain : undefined;
    try {
      const result = await syncLiveCatalogToMetaShop({ catalogId, domain });
      res.status(result.ok ? 200 : 400).json(result);
    } catch {
      res.status(500).json({
        ok: false,
        syncedCount: 0,
        catalogId: catalogId ?? '',
        message: 'Unexpected error while syncing catalog to Meta Shop.',
      });
    }
    return;
  }

  if (route === 'checkout/order') {
    if (method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method not allowed' });
      return;
    }
    try {
      const origin = resolveRequestOrigin(req.headers);
      const result = await processServerCheckout(req.body, origin);
      if (!result.ok) {
        const failure = result as { ok: false; statusCode: number; error: string };
        res.status(failure.statusCode).json({ ok: false, error: failure.error });
        return;
      }
      res.setHeader('Cache-Control', 'no-store');
      res.status(201).json({
        ok: true,
        mode: result.mode,
        checkoutUrl: result.checkoutUrl,
        order: {
          orderNumber: result.order.orderNumber,
          wooOrderId: result.order.wooOrderId,
          placedAt: result.order.placedAt,
          createdAtIso: result.order.createdAtIso,
          customerName: result.order.customerName,
          email: result.order.email,
          phone: result.order.phone,
          addressSummary: result.order.addressSummary,
          paymentMethod: result.order.paymentMethod,
          paymentStatus: result.order.paymentStatus,
          status: result.order.status,
          items: result.order.items,
          subtotal: result.order.subtotal,
          shippingFee: result.order.shippingFee,
          total: result.order.total,
        },
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'Unable to process checkout right now. Please try again.',
      });
    }
    return;
  }

  if (route === 'checkout/verify-session') {
    const raw = req.query?.session_id;
    const sessionId = typeof raw === 'string' ? raw : '';
    const result = await verifyStripeCheckoutSession(sessionId);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(result);
    return;
  }

  res.status(404).json({ ok: false, error: 'API route not found.' });
}
