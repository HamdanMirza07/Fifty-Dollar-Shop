import { getEnvSecretStatus, getSafeStripePublishableKey } from '../../lib/security.ts';
import { getServerStoreSettings } from '../../lib/storeState.ts';

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  json: (body: unknown) => void;
}

export default function handler(_req: unknown, res: ServerlessRes) {
  const settings = getServerStoreSettings();
  const envFlags = getEnvSecretStatus();
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    ok: true,
    settings,
    gatewayStatus: {
      stripeConfigured: envFlags.stripeConfigured,
      stripePublishableConfigured: envFlags.stripePublishableConfigured,
      stripePublishableKey: getSafeStripePublishableKey(),
      stripeWebhookConfigured: envFlags.stripeWebhookConfigured,
      stripeLinkConfigured: Boolean(settings.stripePaymentLinkUrl),
      woocommerceWriteConfigured: envFlags.woocommerceConfigured,
      metaConfigured: envFlags.metaConfigured,
    },
  });
}
