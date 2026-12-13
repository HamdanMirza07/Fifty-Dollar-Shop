import { processServerCheckout } from '../../lib/paymentCheckout.ts';

interface ServerlessReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  json: (body: unknown) => void;
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const rawOrigin = req.headers?.origin;
    const origin = typeof rawOrigin === 'string' ? rawOrigin : undefined;
    const result = await processServerCheckout(req.body, origin);
    if (!result.ok) {
      const failure = result as { ok: false; statusCode: number; error: string };
      res.status(failure.statusCode).json({ ok: false, error: failure.error });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json({
      ok: true,
      mode: result.mode,
      checkoutUrl: result.checkoutUrl,
      order: {
        orderNumber: result.order.orderNumber,
        placedAt: result.order.placedAt,
        createdAtIso: result.order.createdAtIso,
        customerName: result.order.customerName,
        email: result.order.email,
        phone: result.order.phone,
        addressSummary: result.order.addressSummary,
        paymentMethod: result.order.paymentMethod,
        paymentStatus: result.order.paymentStatus,
        status: result.order.status,
        items: result.order.items,
        subtotal: result.order.subtotal,
        shippingFee: result.order.shippingFee,
        total: result.order.total,
      },
    });
  } catch {
    res.status(500).json({
      ok: false,
      error: 'Unable to process checkout right now. Please try again.',
    });
  }
}
