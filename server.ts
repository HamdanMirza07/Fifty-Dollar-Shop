import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getEffectiveCatalog, getWooCredentials } from './lib/woocommerce.ts';
import {
  checkRateLimit,
  claimFirstRunAdminPassword,
  extractBearerToken,
  getAdminAuthStatus,
  getEnvSecretStatus,
  getSafeStripePublishableKey,
  loginCustomerAccount,
  registerCustomerAccount,
  sanitizeText,
  signAuthToken,
  updateClaimedAdminPassword,
  verifyAdminLoginPassword,
  verifyAuthToken,
} from './lib/security.ts';
import {
  addServerBlog,
  addServerBlogsBulk,
  addServerCatalogCategory,
  addServerCatalogProduct,
  deleteServerBlog,
  deleteServerCatalogCategory,
  deleteServerCatalogProduct,
  deleteServerOrder,
  getAdminOrdersSeenAt,
  getOrdersForCustomerEmail,
  getServerOrders,
  getServerStoreSettings,
  markAdminOrdersSeen,
  resetServerBlogs,
  resetServerCatalogOverrides,
  updateServerBlog,
  updateServerCatalogCategory,
  updateServerCatalogProduct,
  updateServerOrderStatus,
  updateServerStoreSettings,
} from './lib/storeState.ts';
import { getBlogImageFetchResult, getPublishedBlogsAsync } from './lib/firebaseBlogs.ts';
import { verifyFirebaseAdminIdToken } from './lib/firebaseAuthVerify.ts';
import { fetchUmamiAdminSummary, normalizeAnalyticsRange } from './lib/umamiAnalytics.ts';
import {
  processServerCheckout,
  processStripeWebhookEvent,
  verifyStripeCheckoutSession,
  verifyStripeSecretConnection,
} from './lib/paymentCheckout.ts';
import {
  buildMetaProductXmlFeed,
  syncLiveCatalogToMetaShop,
  verifyMetaCatalogConnection,
} from './lib/metaCatalog.ts';
import { buildSitemapXml } from './lib/sitemap.ts';
import { renderSeoHtml } from './lib/ssrSeo.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = extractBearerToken(req.headers.authorization);
  const payload = verifyAuthToken(token);
  if (payload && payload.role === 'admin') {
    next();
    return;
  }
  if (token && token.split('.').length === 3) {
    const verified = await verifyFirebaseAdminIdToken(token);
    if (verified.ok) {
      next();
      return;
    }
  }
  res.status(401).json({ ok: false, error: 'Admin authentication required.' });
}

function requireCustomer(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  const payload = verifyAuthToken(token);
  if (!payload || payload.role !== 'customer') {
    res.status(401).json({ ok: false, error: 'Customer authentication required.' });
    return;
  }
  res.locals.customerEmail = payload.sub;
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Global security headers (keep X-Frame-Options unset for AI Studio iframe compatibility)
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(self)'
    );
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Stripe Webhook MUST receive raw payload bytes BEFORE express.json() parses req.body
  app.post(
    '/api/stripe/webhook',
    express.raw({ type: 'application/json' }),
    async (req: Request, res: Response) => {
      try {
        const rawBody = Buffer.isBuffer(req.body)
          ? req.body
          : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {}), 'utf8');
        const sigHeader =
          typeof req.headers['stripe-signature'] === 'string'
            ? req.headers['stripe-signature']
            : undefined;
        const result = await processStripeWebhookEvent(rawBody, sigHeader);
        res.setHeader('Cache-Control', 'no-store');
        res.status(result.statusCode).json({ received: result.ok, message: result.message });
      } catch {
        res.status(500).json({ received: false, error: 'Webhook processing failed' });
      }
    }
  );

  app.use(express.json({ limit: '2mb' }));

  // Malformed JSON error handler
  app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
    if (err && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ ok: false, error: 'Invalid JSON request payload.' });
      return;
    }
    next(err);
  });

  // Public health check (booleans only, never secret values)
  app.get('/api/health', (_req: Request, res: Response) => {
    const flags = getEnvSecretStatus();
    res.json({
      ok: true,
      woocommerceConfigured: flags.woocommerceConfigured,
      stripeConfigured: flags.stripeConfigured,
      stripePublishableConfigured: flags.stripePublishableConfigured,
      stripeWebhookConfigured: flags.stripeWebhookConfigured,
      metaConfigured: flags.metaConfigured,
      fallbackStoreApi: true,
    });
  });

  // Live WooCommerce catalog proxy (includes persisted studio edits/deletes)
  app.get('/api/woocommerce/catalog', async (req: Request, res: Response) => {
    const forceRefresh = req.query.refresh === '1';
    try {
      const catalog = await getEffectiveCatalog(forceRefresh);
      res.setHeader(
        'Cache-Control',
        forceRefresh ? 'no-store' : 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'
      );
      res.json({
        ok: true,
        source: catalog.source,
        fetchedAt: catalog.fetchedAt,
        products: catalog.products,
        categories: catalog.categories,
        overrides: catalog.overrides,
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

  // Public Meta Commerce Scheduled XML Product Feed (strictly non-secret catalog fields)
  app.get('/api/meta/feed', async (_req: Request, res: Response) => {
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
  });

  // Public published blogs feed (auto-synced with sitemap.xml and SSR HTML)
  app.get('/api/blogs', async (req: Request, res: Response) => {
    const rawImage = req.query.image;
    const imageId = (Array.isArray(rawImage) ? String(rawImage[0] ?? '') : typeof rawImage === 'string' ? rawImage : '').trim();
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
    const bypassCache = req.query.refresh === '1';
    const { blogs, source } = await getPublishedBlogsAsync({ bypassCache });
    res.setHeader(
      'Cache-Control',
      bypassCache ? 'no-store' : 'public, max-age=30, s-maxage=60, stale-while-revalidate=300'
    );
    res.json({ ok: true, blogs, source });
  });

  // Dynamic XML Sitemap with absolute https://www.fiftydollarshop.com URLs
  app.get('/sitemap.xml', async (_req: Request, res: Response) => {
    try {
      const xml = await buildSitemapXml();
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.status(200).send(xml);
    } catch {
      res.status(500).send('Unable to generate sitemap right now.');
    }
  });

  // Robots.txt allowing Googlebot, Googlebot-Image, and AdsBot-Google
  app.get('/robots.txt', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).send(
      [
        'User-agent: *',
        'Allow: /',
        '',
        'User-agent: Googlebot',
        'Allow: /',
        '',
        'User-agent: Googlebot-Image',
        'Allow: /',
        '',
        'User-agent: AdsBot-Google',
        'Allow: /',
        '',
        'Sitemap: https://www.fiftydollarshop.com/sitemap.xml',
        '',
      ].join('\n')
    );
  });

  // Direct Meta Shop verification & sync (rate-limited, no admin session lock required)
  const handleMetaVerify = async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`meta-verify:${ip}`, 30, 5 * 60_000)) {
      res.status(429).json({
        ok: false,
        connected: false,
        error: 'Too many Meta verification requests. Please wait a minute.',
      });
      return;
    }
    const overrideId =
      typeof req.body?.catalogId === 'string' ? req.body.catalogId : undefined;
    const result = await verifyMetaCatalogConnection(overrideId);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: result.connected, ...result });
  };

  const handleMetaSync = async (req: Request, res: Response) => {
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
    const catalogId =
      typeof req.body?.catalogId === 'string' ? req.body.catalogId : undefined;
    const domain =
      typeof req.body?.domain === 'string' ? req.body.domain : undefined;
    try {
      const result = await syncLiveCatalogToMetaShop({ catalogId, domain });
      res.setHeader('Cache-Control', 'no-store');
      res.status(result.ok ? 200 : 400).json(result);
    } catch {
      res.status(500).json({
        ok: false,
        syncedCount: 0,
        catalogId: catalogId ?? '',
        message: 'Unexpected error while syncing catalog to Meta Shop.',
      });
    }
  };

  app.post('/api/meta/verify', handleMetaVerify);
  app.post('/api/meta/sync', handleMetaSync);

  // Public store & payment display settings (never leaks any secret keys)
  app.get('/api/payment/methods', (_req: Request, res: Response) => {
    const settings = getServerStoreSettings();
    const envFlags = getEnvSecretStatus();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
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
  });

  // Server-validated checkout & order submission
  app.post('/api/checkout/order', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`checkout:${ip}`, 20, 5 * 60_000)) {
      res.status(429).json({
        ok: false,
        error: 'Too many checkout attempts. Please wait a few minutes and try again.',
      });
      return;
    }

    try {
      const hostCandidate =
        typeof req.headers['x-forwarded-host'] === 'string'
          ? req.headers['x-forwarded-host']
          : typeof req.headers.host === 'string'
            ? req.headers.host
            : '';
      const validHost = /^[A-Za-z0-9.-]+(:[0-9]{1,5})?$/.test(hostCandidate.trim())
        ? `${req.headers['x-forwarded-proto'] === 'http' ? 'http' : 'https'}://${hostCandidate.trim()}`
        : undefined;
      const origin = typeof req.headers.origin === 'string' ? req.headers.origin : validHost;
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
  });

  // Verify Stripe Checkout return session server-side
  app.get('/api/checkout/verify-session', async (req: Request, res: Response) => {
    const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id : '';
    const result = await verifyStripeCheckoutSession(sessionId);
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  // Customer Accounts (least-privilege Bearer tokens)
  app.post('/api/customer/register', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`customer-auth:${ip}`, 20, 15 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait.' });
      return;
    }
    const { name, email, password } = (req.body ?? {}) as Record<string, unknown>;
    const reg = registerCustomerAccount(
      typeof name === 'string' ? name : '',
      typeof email === 'string' ? email : '',
      typeof password === 'string' ? password : ''
    );
    if (!reg.ok || !reg.customer) {
      res.status(400).json({ ok: false, error: reg.error });
      return;
    }
    const token = signAuthToken(reg.customer.email, 'customer');
    res.status(201).json({
      ok: true,
      token,
      customer: reg.customer,
    });
  });

  app.post('/api/customer/login', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`customer-auth:${ip}`, 20, 15 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many login attempts. Please wait.' });
      return;
    }
    const { email, password } = (req.body ?? {}) as Record<string, unknown>;
    const login = loginCustomerAccount(
      typeof email === 'string' ? email : '',
      typeof password === 'string' ? password : ''
    );
    if (!login.ok || !login.customer) {
      res.status(401).json({ ok: false, error: login.error });
      return;
    }
    const token = signAuthToken(login.customer.email, 'customer');
    res.json({
      ok: true,
      token,
      customer: login.customer,
    });
  });

  app.get('/api/customer/orders', requireCustomer, (_req: Request, res: Response) => {
    const email = String(res.locals.customerEmail ?? '');
    const orders = getOrdersForCustomerEmail(email);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, orders });
  });

  // Admin Auth Status, First-Run Setup Claim, and Login
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      ...getAdminAuthStatus(),
    });
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-auth:${ip}`, 10, 15 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many setup attempts. Wait 15 minutes.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = claimFirstRunAdminPassword(password);
    if (!result.ok) {
      res.status(409).json({ ok: false, error: result.error });
      return;
    }
    const token = signAuthToken('studio-admin', 'admin');
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json({ ok: true, token });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-auth:${ip}`, 12, 15 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many login attempts. Wait 15 minutes.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyAdminLoginPassword(password)) {
      res.status(401).json({ ok: false, error: 'Incorrect administrator secret key.' });
      return;
    }
    const token = signAuthToken('studio-admin', 'admin');
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, token });
  });

  app.post('/api/admin/google-login', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-google-auth:${ip}`, 20, 15 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many sign-in attempts. Wait 15 minutes.' });
      return;
    }
    const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken : '';
    const verified = await verifyFirebaseAdminIdToken(idToken);
    if (!verified.ok) {
      res.status(403).json({ ok: false, error: verified.error });
      return;
    }
    const token = signAuthToken(verified.email, 'admin');
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, token, email: verified.email });
  });

  // Protected Admin Routes
  app.get('/api/admin/verify', requireAdmin, (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/admin/analytics', requireAdmin, async (req: Request, res: Response) => {
    const range = normalizeAnalyticsRange(req.query.range);
    const summary = await fetchUmamiAdminSummary(range);
    res.setHeader('Cache-Control', 'no-store');
    res.json(summary);
  });

  app.post('/api/admin/password', requireAdmin, (req: Request, res: Response) => {
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const result = updateClaimedAdminPassword(currentPassword, newPassword);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/security-status', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      ...getEnvSecretStatus(),
      ...getAdminAuthStatus(),
    });
  });

  app.post('/api/admin/stripe/verify', requireAdmin, async (_req: Request, res: Response) => {
    const result = await verifyStripeSecretConnection();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, ...result });
  });

  app.post('/api/admin/meta/verify', handleMetaVerify);
  app.post('/api/admin/meta/sync', handleMetaSync);

  // Protected Admin Catalog CRUD (persisted across refreshes)
  app.post('/api/admin/catalog/products', requireAdmin, (req: Request, res: Response) => {
    const result = addServerCatalogProduct(req.body);
    res.setHeader('Cache-Control', 'no-store');
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.status(201).json({ ok: true, product: result.product, overrides: result.overrides });
  });

  app.put('/api/admin/catalog/products/:id', requireAdmin, (req: Request, res: Response) => {
    const id = decodeURIComponent(req.params.id ?? '');
    const result = updateServerCatalogProduct(id, req.body);
    res.setHeader('Cache-Control', 'no-store');
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true, product: result.product, overrides: result.overrides });
  });

  app.delete('/api/admin/catalog/products/:id', requireAdmin, (req: Request, res: Response) => {
    const id = decodeURIComponent(req.params.id ?? '');
    const result = deleteServerCatalogProduct(id);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, overrides: result.overrides });
  });

  app.post('/api/admin/catalog/categories', requireAdmin, (req: Request, res: Response) => {
    const result = addServerCatalogCategory(req.body);
    res.setHeader('Cache-Control', 'no-store');
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.status(201).json({ ok: true, category: result.category, overrides: result.overrides });
  });

  app.put('/api/admin/catalog/categories/:id', requireAdmin, (req: Request, res: Response) => {
    const id = decodeURIComponent(req.params.id ?? '');
    const result = updateServerCatalogCategory(id, req.body);
    res.setHeader('Cache-Control', 'no-store');
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true, category: result.category, overrides: result.overrides });
  });

  app.delete('/api/admin/catalog/categories/:id', requireAdmin, (req: Request, res: Response) => {
    const id = decodeURIComponent(req.params.id ?? '');
    const linked = Array.isArray(req.body?.linkedProductIds) ? req.body.linkedProductIds : [];
    const result = deleteServerCatalogCategory(id, linked);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, overrides: result.overrides });
  });

  app.post('/api/admin/catalog/reset', requireAdmin, (_req: Request, res: Response) => {
    const overrides = resetServerCatalogOverrides();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, overrides });
  });

  // Protected Admin Blog CMS CRUD (persisted so sitemap.xml & SSR stay in sync)
  app.post('/api/admin/blogs', requireAdmin, (req: Request, res: Response) => {
    const result = addServerBlog(req.body);
    res.setHeader('Cache-Control', 'no-store');
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.status(201).json({ ok: true, blog: result.blog, blogs: result.blogs });
  });

  app.post('/api/admin/blogs/bulk', requireAdmin, (req: Request, res: Response) => {
    const mode = req.body?.mode === 'replace' ? 'replace' : 'append';
    const result = addServerBlogsBulk(req.body?.blogs, mode);
    res.setHeader('Cache-Control', 'no-store');
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.status(200).json({ ok: true, blogs: result.blogs, addedCount: result.addedCount });
  });

  app.post('/api/admin/blogs/reset', requireAdmin, (_req: Request, res: Response) => {
    const blogs = resetServerBlogs();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, blogs });
  });

  app.put('/api/admin/blogs/:id', requireAdmin, (req: Request, res: Response) => {
    const id = decodeURIComponent(req.params.id ?? '');
    const result = updateServerBlog(id, req.body);
    res.setHeader('Cache-Control', 'no-store');
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true, blog: result.blog, blogs: result.blogs });
  });

  app.delete('/api/admin/blogs/:id', requireAdmin, (req: Request, res: Response) => {
    const id = decodeURIComponent(req.params.id ?? '');
    const result = deleteServerBlog(id);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, blogs: result.blogs });
  });

  app.get('/api/admin/settings', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, settings: getServerStoreSettings() });
  });

  app.put('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
    const updated = updateServerStoreSettings(req.body);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, settings: updated });
  });

  app.get('/api/admin/orders', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      orders: getServerOrders(),
      adminOrdersSeenAt: getAdminOrdersSeenAt(),
    });
  });

  app.post('/api/admin/orders/mark-seen', requireAdmin, (req: Request, res: Response) => {
    const seenAt = typeof req.body?.seenAt === 'string' ? req.body.seenAt : undefined;
    const adminOrdersSeenAt = markAdminOrdersSeen(seenAt);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, adminOrdersSeenAt });
  });

  app.patch('/api/admin/orders/:orderNumber', requireAdmin, (req: Request, res: Response) => {
    const orderNumber = sanitizeText(req.params.orderNumber, 40);
    const result = updateServerOrderStatus(orderNumber, req.body?.status);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: 'Order not found or invalid status.' });
      return;
    }
    res.json({ ok: true, order: result.order });
  });

  app.delete('/api/admin/orders/:orderNumber', requireAdmin, (req: Request, res: Response) => {
    const orderNumber = sanitizeText(req.params.orderNumber, 40);
    const deleted = deleteServerOrder(orderNumber);
    if (!deleted) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }
    res.json({ ok: true });
  });

  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isDevFlag = process.argv.includes('--dev');
  const useProductionAssets =
    process.env.NODE_ENV === 'production' ||
    (!isDevFlag && fs.existsSync(distIndex));

  const isHtmlPageRequest = (req: Request): boolean => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return false;
    const p = req.path;
    if (
      p.startsWith('/api/') ||
      p.startsWith('/@') ||
      p.startsWith('/src/') ||
      p.startsWith('/node_modules/') ||
      p.startsWith('/assets/') ||
      p === '/sitemap.xml' ||
      p === '/robots.txt'
    ) {
      return false;
    }
    if (/\.[a-z0-9]{1,8}$/i.test(p)) {
      return false;
    }
    const accept = String(req.headers.accept ?? '');
    return accept.includes('text/html') || accept.includes('*/*') || accept === '';
  };

  if (!useProductionAssets) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    const devIndexPath = path.resolve(__dirname, 'index.html');
    app.get('*', async (req: Request, res: Response, next: NextFunction) => {
      if (!isHtmlPageRequest(req)) {
        next();
        return;
      }
      try {
        const rawTemplate = fs.readFileSync(devIndexPath, 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const result = await renderSeoHtml(transformed, req.path);
        if (result.redirectTo) {
          res.redirect(301, result.redirectTo);
          return;
        }
        res
          .status(result.status)
          .set('Content-Type', 'text/html; charset=utf-8')
          .set('Cache-Control', result.status === 404 ? 'no-store' : 'no-cache')
          .send(result.html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    app.use(express.static(distDir, { index: false }));
    app.get('*', async (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ ok: false, error: 'API route not found' });
        return;
      }
      if (!fs.existsSync(distIndex)) {
        res.status(404).send('Build output not found.');
        return;
      }
      try {
        const template = fs.readFileSync(distIndex, 'utf8');
        const result = await renderSeoHtml(template, req.path);
        if (result.redirectTo) {
          res.redirect(301, result.redirectTo);
          return;
        }
        res
          .status(result.status)
          .set('Content-Type', 'text/html; charset=utf-8')
          .set(
            'Cache-Control',
            result.status === 404 ? 'no-store' : 'public, max-age=60, stale-while-revalidate=300'
          )
          .send(result.html);
      } catch {
        res.status(500).send('Unable to render page right now.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fifty Dollar Shop server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
