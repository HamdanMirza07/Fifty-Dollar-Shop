import { processStripeWebhookEvent } from '../../lib/paymentCheckout.ts';

export const config = {
  api: {
    bodyParser: false,
  },
};

interface RawReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  [Symbol.asyncIterator]?: () => AsyncIterator<Buffer | string>;
}

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  json: (body: unknown) => void;
}

async function readRawBody(req: RawReq): Promise<Buffer> {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');

  const chunks: Buffer[] = [];
  if (req[Symbol.asyncIterator]) {
    for await (const chunk of req as AsyncIterable<Buffer | string>) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8'));
    }
    return Buffer.concat(chunks);
  }

  if (req.body && typeof req.body === 'object') {
    return Buffer.from(JSON.stringify(req.body), 'utf8');
  }

  return Buffer.alloc(0);
}

export default async function handler(req: RawReq, res: ServerlessRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const rawBody = await readRawBody(req);
    const sigRaw = req.headers?.['stripe-signature'];
    const signature = Array.isArray(sigRaw) ? sigRaw[0] : sigRaw;

    const result = await processStripeWebhookEvent(rawBody, signature);
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.statusCode).json({
      received: result.ok,
      message: result.message,
    });
  } catch (err) {
    console.error(
      '[stripe-webhook] handler exception:',
      err instanceof Error ? err.message : 'Unknown error'
    );
    res.status(500).json({ received: false, error: 'Webhook processing error' });
  }
}
