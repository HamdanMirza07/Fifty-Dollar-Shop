import {
  checkRateLimit,
  extractBearerToken,
  loginCustomerAccount,
  registerCustomerAccount,
  signAuthToken,
  verifyAuthToken,
} from '../../lib/security.ts';
import { getOrdersForCustomerEmail } from '../../lib/storeState.ts';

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

function getRoute(req: ServerlessReq): string {
  const rawRoute = req.query?.route;
  if (typeof rawRoute === 'string' && rawRoute.trim()) {
    return rawRoute.replace(/^\/+|\/+$/g, '');
  }
  const urlPath = (req.url ?? '').split('?')[0];
  return urlPath.replace(/^\/api\/customer\/?/i, '').replace(/\/+$/g, '');
}

function getClientIp(req: ServerlessReq): string {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return 'serverless';
}

export default function handler(req: ServerlessReq, res: ServerlessRes) {
  res.setHeader('Cache-Control', 'no-store');
  const method = (req.method ?? 'GET').toUpperCase();
  const route = getRoute(req);
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;

  if (route === 'register' && method === 'POST') {
    const ip = getClientIp(req);
    if (!checkRateLimit(`customer-auth:${ip}`, 20, 15 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait.' });
      return;
    }
    const reg = registerCustomerAccount(
      typeof body.name === 'string' ? body.name : '',
      typeof body.email === 'string' ? body.email : '',
      typeof body.password === 'string' ? body.password : ''
    );
    if (!reg.ok || !reg.customer) {
      res.status(400).json({ ok: false, error: reg.error });
      return;
    }
    const token = signAuthToken(reg.customer.email, 'customer');
    res.status(201).json({ ok: true, token, customer: reg.customer });
    return;
  }

  if (route === 'login' && method === 'POST') {
    const ip = getClientIp(req);
    if (!checkRateLimit(`customer-auth:${ip}`, 20, 15 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many login attempts. Please wait.' });
      return;
    }
    const login = loginCustomerAccount(
      typeof body.email === 'string' ? body.email : '',
      typeof body.password === 'string' ? body.password : ''
    );
    if (!login.ok || !login.customer) {
      res.status(401).json({ ok: false, error: login.error });
      return;
    }
    const token = signAuthToken(login.customer.email, 'customer');
    res.status(200).json({ ok: true, token, customer: login.customer });
    return;
  }

  if (route === 'orders' && method === 'GET') {
    const rawAuth = req.headers?.authorization;
    const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
    const token = extractBearerToken(authHeader);
    const payload = verifyAuthToken(token);
    if (!payload || payload.role !== 'customer') {
      res.status(401).json({ ok: false, error: 'Customer authentication required.' });
      return;
    }
    const orders = getOrdersForCustomerEmail(payload.sub);
    res.status(200).json({ ok: true, orders });
    return;
  }

  res.status(404).json({ ok: false, error: 'Customer endpoint not found.' });
}
