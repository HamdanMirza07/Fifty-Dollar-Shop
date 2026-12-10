import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { fetchLiveWooCatalog, getWooCredentials } from './lib/woocommerce.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.get('/api/health', (_req: Request, res: Response) => {
    const configured = Boolean(getWooCredentials());
    res.json({
      ok: true,
      woocommerceConfigured: configured,
      fallbackStoreApi: true,
    });
  });

  app.get('/api/woocommerce/catalog', async (req: Request, res: Response) => {
    const forceRefresh = req.query.refresh === '1';
    try {
      const catalog = await fetchLiveWooCatalog(forceRefresh);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        source: catalog.source,
        fetchedAt: catalog.fetchedAt,
        products: catalog.products,
        categories: catalog.categories,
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

  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isDevFlag = process.argv.includes('--dev');
  const useProductionAssets =
    process.env.NODE_ENV === 'production' ||
    (!isDevFlag && fs.existsSync(distIndex));

  if (!useProductionAssets) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ ok: false, error: 'API route not found' });
        return;
      }
      if (fs.existsSync(distIndex)) {
        res.sendFile(distIndex);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fifty Dollar Shop server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
