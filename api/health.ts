import { getEnvSecretStatus } from '../lib/security.ts';

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  json: (body: unknown) => void;
}

export default function handler(_req: unknown, res: ServerlessRes) {
  const flags = getEnvSecretStatus();
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    ok: true,
    woocommerceConfigured: flags.woocommerceConfigured,
    stripeConfigured: flags.stripeConfigured,
    stripePublishableConfigured: flags.stripePublishableConfigured,
    stripeWebhookConfigured: flags.stripeWebhookConfigured,
    metaConfigured: flags.metaConfigured,
    fallbackStoreApi: true,
  });
}
