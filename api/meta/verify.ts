import { checkRateLimit } from '../../lib/security.ts';
import { verifyMetaCatalogConnection } from '../../lib/metaCatalog.ts';

interface ServerlessReq {
  method?: string;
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

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  res.setHeader('Cache-Control', 'no-store');
  if ((req.method ?? 'POST').toUpperCase() !== 'POST') {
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

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;
  const overrideId = typeof body.catalogId === 'string' ? body.catalogId : undefined;
  const result = await verifyMetaCatalogConnection(overrideId);
  res.status(200).json({ ok: result.connected, ...result });
}
