import { buildSitemapXml } from '../lib/sitemap.ts';

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  send: (body: string) => void;
}

export default async function handler(_req: unknown, res: ServerlessRes) {
  try {
    const xml = await buildSitemapXml();
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.status(200).send(xml);
  } catch (err) {
    console.error('[sitemap] generation error:', err instanceof Error ? err.message : 'Unknown error');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.status(500).send('Unable to generate sitemap right now.');
  }
}
