import {
  checkRateLimit,
  claimFirstRunAdminPassword,
  extractBearerToken,
  getAdminAuthStatus,
  getEnvSecretStatus,
  sanitizeText,
  signAuthToken,
  updateClaimedAdminPassword,
  verifyAdminLoginPassword,
  verifyAuthToken,
} from './security.ts';
import { verifyFirebaseAdminIdToken } from './firebaseAuthVerify.ts';
import { fetchUmamiAdminSummary, normalizeAnalyticsRange } from './umamiAnalytics.ts';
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
} from './storeState.ts';
import { verifyStripeSecretConnection } from './paymentCheckout.ts';
import {
  syncLiveCatalogToMetaShop,
  verifyMetaCatalogConnection,
} from './metaCatalog.ts';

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
}

function getClientIp(req: ServerlessReq): string {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return 'serverless';
}

async function getAdminBearer(req: ServerlessReq): Promise<boolean> {
  const raw = req.headers?.authorization;
  const authHeader = Array.isArray(raw) ? raw[0] : raw;
  const token = extractBearerToken(authHeader);
  if (!token) return false;
  const payload = verifyAuthToken(token);
  if (payload && payload.role === 'admin') {
    return true;
  }
  // Stateless cross-container check for Firebase Google ID tokens
  if (token.split('.').length === 3) {
    const verified = await verifyFirebaseAdminIdToken(token);
    return verified.ok;
  }
  return false;
}

export async function handleAdminApi(
  req: ServerlessReq,
  res: ServerlessRes,
  subRoute: string
) {
  res.setHeader('Cache-Control', 'no-store');
  const method = (req.method ?? 'GET').toUpperCase();
  const route = subRoute.replace(/^\/+|\/+$/g, '');
  const segments = route ? route.split('/').filter(Boolean) : [];
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;

  if (route === 'status' && method === 'GET') {
    res.status(200).json({ ok: true, ...getAdminAuthStatus() });
    return;
  }

  if (route === 'claim' && method === 'POST') {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-auth:${ip}`, 10, 15 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many setup attempts. Wait 15 minutes.' });
      return;
    }
    const password = typeof body.password === 'string' ? body.password : '';
    const result = claimFirstRunAdminPassword(password);
    if (!result.ok) {
      res.status(409).json({ ok: false, error: result.error });
      return;
    }
    const token = signAuthToken('studio-admin', 'admin');
    res.status(201).json({ ok: true, token });
    return;
  }

  if (route === 'login' && method === 'POST') {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-auth:${ip}`, 12, 15 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many login attempts. Wait 15 minutes.' });
      return;
    }
    const password = typeof body.password === 'string' ? body.password : '';
    if (!verifyAdminLoginPassword(password)) {
      res.status(401).json({ ok: false, error: 'Incorrect administrator secret key.' });
      return;
    }
    const token = signAuthToken('studio-admin', 'admin');
    res.status(200).json({ ok: true, token });
    return;
  }

  if (route === 'google-login' && method === 'POST') {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-google-auth:${ip}`, 20, 15 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many sign-in attempts. Wait 15 minutes.' });
      return;
    }
    const idToken = typeof body.idToken === 'string' ? body.idToken : '';
    const verified = await verifyFirebaseAdminIdToken(idToken);
    if (!verified.ok) {
      res.status(403).json({ ok: false, error: verified.error });
      return;
    }
    const token = signAuthToken(verified.email, 'admin');
    res.status(200).json({ ok: true, token, email: verified.email });
    return;
  }

  if (route === 'meta/verify' && method === 'POST') {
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

  if (route === 'meta/sync' && method === 'POST') {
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

  // All routes below require valid Admin Bearer token
  if (!(await getAdminBearer(req))) {
    res.status(401).json({ ok: false, error: 'Admin authentication required.' });
    return;
  }

  if (route === 'verify' && method === 'GET') {
    res.status(200).json({ ok: true });
    return;
  }

  if (route === 'analytics' && method === 'GET') {
    const queryRange =
      req.query && typeof req.query.range === 'string'
        ? req.query.range
        : undefined;
    const summary = await fetchUmamiAdminSummary(normalizeAnalyticsRange(queryRange));
    res.status(200).json(summary);
    return;
  }

  if (route === 'password' && method === 'POST') {
    const currentPassword =
      typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const result = updateClaimedAdminPassword(currentPassword, newPassword);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.status(200).json({ ok: true });
    return;
  }

  if (route === 'security-status' && method === 'GET') {
    res.status(200).json({
      ok: true,
      ...getEnvSecretStatus(),
      ...getAdminAuthStatus(),
    });
    return;
  }

  if (route === 'stripe/verify' && method === 'POST') {
    const result = await verifyStripeSecretConnection();
    res.status(200).json({ ok: true, ...result });
    return;
  }

  if (route === 'catalog/products' && method === 'POST') {
    const result = addServerCatalogProduct(req.body);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.status(201).json({ ok: true, product: result.product, overrides: result.overrides });
    return;
  }

  if (segments[0] === 'catalog' && segments[1] === 'products' && segments[2]) {
    const id = decodeURIComponent(segments[2]);
    if (method === 'PUT') {
      const result = updateServerCatalogProduct(id, req.body);
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error });
        return;
      }
      res.status(200).json({ ok: true, product: result.product, overrides: result.overrides });
      return;
    }
    if (method === 'DELETE') {
      const result = deleteServerCatalogProduct(id);
      res.status(200).json({ ok: true, overrides: result.overrides });
      return;
    }
  }

  if (route === 'catalog/categories' && method === 'POST') {
    const result = addServerCatalogCategory(req.body);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.status(201).json({ ok: true, category: result.category, overrides: result.overrides });
    return;
  }

  if (segments[0] === 'catalog' && segments[1] === 'categories' && segments[2]) {
    const id = decodeURIComponent(segments[2]);
    if (method === 'PUT') {
      const result = updateServerCatalogCategory(id, req.body);
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error });
        return;
      }
      res.status(200).json({ ok: true, category: result.category, overrides: result.overrides });
      return;
    }
    if (method === 'DELETE') {
      const linked = Array.isArray(body.linkedProductIds)
        ? body.linkedProductIds.map((x) => String(x))
        : [];
      const result = deleteServerCatalogCategory(id, linked);
      res.status(200).json({ ok: true, overrides: result.overrides });
      return;
    }
  }

  if (route === 'catalog/reset' && method === 'POST') {
    const overrides = resetServerCatalogOverrides();
    res.status(200).json({ ok: true, overrides });
    return;
  }

  if (route === 'blogs' && method === 'POST') {
    const result = addServerBlog(req.body);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.status(201).json({ ok: true, blog: result.blog, blogs: result.blogs });
    return;
  }

  if (route === 'blogs/bulk' && method === 'POST') {
    const mode = body.mode === 'replace' ? 'replace' : 'append';
    const result = addServerBlogsBulk(body.blogs, mode);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.status(200).json({ ok: true, blogs: result.blogs, addedCount: result.addedCount });
    return;
  }

  if (route === 'blogs/reset' && method === 'POST') {
    const blogs = resetServerBlogs();
    res.status(200).json({ ok: true, blogs });
    return;
  }

  if (segments[0] === 'blogs' && segments[1]) {
    const id = decodeURIComponent(segments[1]);
    if (method === 'PUT') {
      const result = updateServerBlog(id, req.body);
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error });
        return;
      }
      res.status(200).json({ ok: true, blog: result.blog, blogs: result.blogs });
      return;
    }
    if (method === 'DELETE') {
      const result = deleteServerBlog(id);
      res.status(200).json({ ok: true, blogs: result.blogs });
      return;
    }
  }

  if (route === 'settings') {
    if (method === 'GET') {
      res.status(200).json({ ok: true, settings: getServerStoreSettings() });
      return;
    }
    if (method === 'PUT') {
      const updated = updateServerStoreSettings(req.body);
      res.status(200).json({ ok: true, settings: updated });
      return;
    }
  }

  if (route === 'orders' && method === 'GET') {
    res.status(200).json({
      ok: true,
      orders: getServerOrders(),
      adminOrdersSeenAt: getAdminOrdersSeenAt(),
    });
    return;
  }

  if (route === 'orders/mark-seen' && method === 'POST') {
    const seenAt = typeof body.seenAt === 'string' ? body.seenAt : undefined;
    const adminOrdersSeenAt = markAdminOrdersSeen(seenAt);
    res.status(200).json({ ok: true, adminOrdersSeenAt });
    return;
  }

  if (segments[0] === 'orders' && segments[1]) {
    const orderNumber = sanitizeText(decodeURIComponent(segments[1]), 40);
    if (method === 'PATCH') {
      const result = updateServerOrderStatus(orderNumber, body.status);
      if (!result.ok) {
        res.status(400).json({ ok: false, error: 'Order not found or invalid status.' });
        return;
      }
      res.status(200).json({ ok: true, order: result.order });
      return;
    }
    if (method === 'DELETE') {
      const deleted = deleteServerOrder(orderNumber);
      if (!deleted) {
        res.status(404).json({ ok: false, error: 'Order not found.' });
        return;
      }
      res.status(200).json({ ok: true });
      return;
    }
  }

  res.status(404).json({ ok: false, error: 'Admin endpoint not found.' });
}
