import { getWooCredentials } from '../lib/woocommerce.ts';

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  json: (body: unknown) => void;
}

export default function handler(_req: unknown, res: ServerlessRes) {
  res.status(200).json({
    ok: true,
    woocommerceConfigured: Boolean(getWooCredentials()),
    fallbackStoreApi: true,
  });
}
