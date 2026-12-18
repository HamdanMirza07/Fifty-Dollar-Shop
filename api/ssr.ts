import fs from 'fs';
import path from 'path';
import { renderSeoHtml } from '../lib/ssrSeo.ts';

interface ServerlessReq {
  url?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  send: (body: string) => void;
  end: () => void;
}

let cachedTemplate: string | null = null;

function readIndexTemplate(): string {
  if (cachedTemplate) return cachedTemplate;
  const candidates = [
    path.resolve(process.cwd(), 'dist/index.html'),
    path.resolve(process.cwd(), 'index.html'),
  ];
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      cachedTemplate = fs.readFileSync(filePath, 'utf8');
      return cachedTemplate;
    }
  }
  throw new Error('HTML template not found.');
}

function extractPathname(req: ServerlessReq): string {
  const qPath = req.query?.__path;
  if (typeof qPath === 'string' && qPath.trim()) {
    return qPath.startsWith('/') ? qPath : `/${qPath}`;
  }
  if (Array.isArray(qPath) && qPath[0]) {
    const joined = qPath.join('/');
    return joined.startsWith('/') ? joined : `/${joined}`;
  }
  const rawUrl = req.url ?? '/';
  return rawUrl.split('?')[0] || '/';
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  try {
    const template = readIndexTemplate();
    const pathname = extractPathname(req);
    const result = await renderSeoHtml(template, pathname);

    if (result.redirectTo) {
      res.setHeader('Location', result.redirectTo);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.status(301).end();
      return;
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader(
      'Cache-Control',
      result.status === 404
        ? 'no-store'
        : 'public, s-maxage=60, stale-while-revalidate=300'
    );
    res.status(result.status).send(result.html);
  } catch (err) {
    console.error('[ssr] render error:', err instanceof Error ? err.message : 'Unknown error');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.status(500).send('Internal server error.');
  }
}
