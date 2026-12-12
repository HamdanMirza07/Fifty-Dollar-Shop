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
} from '../../lib/security.ts';
import {
  deleteServerOrder,
  getServerOrders,
  getServerStoreSettings,
  updateServerOrderStatus,
  updateServerStoreSettings,
} from '../../lib/storeState.ts';
import { verifyStripeSecretConnection } from '../../lib/paymentCheckout.ts';
import {
  syncLiveCatalogToMetaShop,
  verifyMetaCatalogConnection,
} from '../../lib/metaCatalog.ts';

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

function getRouteSegments(req: ServerlessReq): string[] {
  const rawRoute = req.query?.route;
  if (typeof rawRoute === 'string' && rawRoute.trim()) {
    return rawRoute.split('/').filter(Boolean);
  }
  const urlPath = (req.url ?? '').split('?')[0];
  const stripped = urlPath.replace(/^\/api\/admin\/?/i, '');
  return stripped.split('/').filter(Boolean);
}

function getClientIp(req: ServerlessReq): string {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return 'serverless';
}

function getAdminBearer(req: ServerlessReq): boolean {
  const raw = req.headers?.authorization;
  const authHeader = Array.isArray(raw) ? raw[0] : raw;
  const token = extractBearerToken(authHeader);
  const payload = verifyAuthToken(token);
  return Boolean(payload && payload.role === 'admin');
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  res.setHeader('Cache-Control', 'no-store');
  const method = (req.method ?? 'GET').toUpperCase();
  const segments = getRouteSegments(req);
  const route = segments.join('/');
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

  // All routes below require valid Admin Bearer token
  if (!getAdminBearer(req)) {
    res.status(401).json({ ok: false, error: 'Admin authentication required.' });
    return;
  }

  if (route === 'verify' && method === 'GET') {
    res.status(200).json({ ok: true });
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

  if (route === 'meta/verify' && method === 'POST') {
    const overrideId = typeof body.catalogId === 'string' ? body.catalogId : undefined;
    const result = await verifyMetaCatalogConnection(overrideId);
    res.status(200).json({ ok: true, ...result });
    return;
  }

  if (route === 'meta/sync' && method === 'POST') {
    try {
      const result = await syncLiveCatalogToMetaShop();
      res.status(result.ok ? 200 : 400).json(result);
    } catch {
      res.status(500).json({
        ok: false,
        syncedCount: 0,
        catalogId: '',
        message: 'Unexpected error while syncing catalog to Meta Shop.',
      });
    }
    return;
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
    res.status(200).json({ ok: true, orders: getServerOrders() });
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
