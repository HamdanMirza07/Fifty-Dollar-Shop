import { getEffectiveCatalog, getWooCredentials } from '../../lib/woocommerce.ts';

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
}
