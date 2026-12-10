import { fetchLiveWooCatalog, getWooCredentials } from '../../lib/woocommerce.ts';

interface ServerlessReq {
  query?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  json: (body: unknown) => void;
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  const refreshParam = req.query?.refresh;
  const forceRefresh = refreshParam === '1';

  try {
    const catalog = await fetchLiveWooCatalog(forceRefresh);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      ok: true,
      source: catalog.source,
      fetchedAt: catalog.fetchedAt,
      products: catalog.products,
      categories: catalog.categories,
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
}
