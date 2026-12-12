import { checkRateLimit } from '../../lib/security.ts';
import { syncLiveCatalogToMetaShop } from '../../lib/metaCatalog.ts';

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

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;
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
}
