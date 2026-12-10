import { verifyStripeCheckoutSession } from '../../lib/paymentCheckout.ts';

interface ServerlessReq {
  query?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  json: (body: unknown) => void;
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  const raw = req.query?.session_id;
  const sessionId = typeof raw === 'string' ? raw : '';
  const result = await verifyStripeCheckoutSession(sessionId);
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(result);
}
