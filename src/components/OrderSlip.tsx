import { useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Printer,
} from 'lucide-react';
import type { OrderReceipt } from '../context/CartContext';
import type { StoreSettings } from '../context/StoreContext';

interface OrderSlipProps {
  order: OrderReceipt;
  storeSettings: StoreSettings;
  formatPrice: (usdAmount: number, options?: { compact?: boolean }) => string;
  compact?: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPrintableSlipHtml(
  order: OrderReceipt,
  storeSettings: StoreSettings,
  formatPrice: (usdAmount: number, options?: { compact?: boolean }) => string
): string {
  const paymentDisplay =
    order.paymentMethod === 'Bank Transfer' ? 'Wise / NayaPay' : order.paymentMethod;
  const rowsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;">
          <div style="font-weight:700;color:#0f172a;">${escapeHtml(item.name)}</div>
          <div style="font-size:11px;color:#64748b;">SKU: ${escapeHtml(item.sku)} · ${escapeHtml(item.variantName)}</div>
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;font-family:monospace;">${item.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;">${escapeHtml(formatPrice(item.price))}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;font-family:monospace;">${escapeHtml(formatPrice(item.price * item.quantity))}</td>
      </tr>`
    )
    .join('');

  const wiseBlock =
    order.paymentMethod === 'Bank Transfer'
      ? `
      <div style="margin-top:18px;padding:14px 16px;border-radius:10px;border:1px solid #bfdbfe;background:#eff6ff;font-size:12px;color:#1e293b;">
        <div style="font-weight:700;color:#0047B3;margin-bottom:6px;">Wise / NayaPay Payment Instructions</div>
        <div><strong>Bank / Wallet:</strong> ${escapeHtml(storeSettings.bankTransferDetails.bankName)}</div>
        <div><strong>Account Holder:</strong> ${escapeHtml(storeSettings.bankTransferDetails.accountName)}</div>
        <div><strong>Account Number:</strong> ${escapeHtml(storeSettings.bankTransferDetails.accountNumberMasked)}</div>
        <div><strong>Reference Memo:</strong> ${escapeHtml(storeSettings.bankTransferDetails.routingOrIban)} (Quote #${escapeHtml(order.orderNumber)})</div>
      </div>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Order Slip ${escapeHtml(order.orderNumber)} – ${escapeHtml(storeSettings.storeName)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 28px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #ffffff; }
    .slip { max-width: 720px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 14px; padding: 28px; }
    @media print {
      body { padding: 0; }
      .slip { border: none; padding: 12px; }
    }
  </style>
</head>
<body>
  <div class="slip">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:2px solid #021B4D;padding-bottom:16px;">
      <div>
        <div style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#0047B3;">Official Order Slip</div>
        <h1 style="margin:4px 0 0;font-size:24px;color:#021B4D;">${escapeHtml(storeSettings.storeName)}</h1>
        <div style="margin-top:4px;font-size:12px;color:#475569;">${escapeHtml(storeSettings.supportEmail)} · fiftydollarshop.com</div>
      </div>
      <div style="text-align:right;">
        <div style="display:inline-block;padding:5px 10px;border-radius:8px;background:#021B4D;color:#FFC20E;font-family:monospace;font-size:13px;font-weight:700;">#${escapeHtml(order.orderNumber)}</div>
        <div style="margin-top:6px;font-size:12px;color:#475569;">Date: <strong>${escapeHtml(order.placedAt)}</strong></div>
        <div style="margin-top:2px;font-size:12px;color:#475569;">Status: <strong>${escapeHtml(order.status ?? 'Processing')}</strong>${order.paymentStatus ? ` · ${escapeHtml(order.paymentStatus)}` : ''}</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:18px;font-size:12px;">
      <div style="padding:12px 14px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
        <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#64748b;margin-bottom:6px;">Customer &amp; Shipping</div>
        <div style="font-weight:700;color:#0f172a;font-size:13px;">${escapeHtml(order.customerName)}</div>
        <div style="margin-top:3px;color:#334155;">${escapeHtml(order.email)}</div>
        ${order.phone ? `<div style="margin-top:2px;color:#334155;">${escapeHtml(order.phone)}</div>` : ''}
        <div style="margin-top:4px;color:#334155;">${escapeHtml(order.addressSummary)}</div>
      </div>
      <div style="padding:12px 14px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
        <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#64748b;margin-bottom:6px;">Payment Summary</div>
        <div style="font-weight:700;color:#0f172a;font-size:13px;">${escapeHtml(paymentDisplay)}</div>
        <div style="margin-top:3px;color:#334155;">Payment Status: <strong>${escapeHtml(order.paymentStatus ?? 'Verified')}</strong></div>
        <div style="margin-top:3px;color:#334155;">Pricing Rule: Server-Verified $50 Flat</div>
      </div>
    </div>

    ${wiseBlock}

    <table style="width:100%;border-collapse:collapse;margin-top:20px;font-size:12px;">
      <thead>
        <tr style="background:#f1f5f9;text-align:left;color:#475569;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;">
          <th style="padding:10px 8px;border-bottom:1px solid #cbd5e1;">Item</th>
          <th style="padding:10px 8px;border-bottom:1px solid #cbd5e1;text-align:center;">Qty</th>
          <th style="padding:10px 8px;border-bottom:1px solid #cbd5e1;text-align:right;">Price</th>
          <th style="padding:10px 8px;border-bottom:1px solid #cbd5e1;text-align:right;">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div style="margin-top:16px;margin-left:auto;max-width:280px;font-size:13px;">
      <div style="display:flex;justify-content:space-between;padding:4px 0;color:#475569;">
        <span>Subtotal</span>
        <span style="font-family:monospace;">${escapeHtml(formatPrice(order.subtotal))}</span>
      </div>
      <div style="display:flex;justify-content:space-between;padding:4px 0;color:#475569;">
        <span>Express Shipping</span>
        <span style="font-family:monospace;">${order.shippingFee === 0 ? 'FREE' : escapeHtml(formatPrice(order.shippingFee))}</span>
      </div>
      <div style="display:flex;justify-content:space-between;padding:10px 0 0;margin-top:6px;border-top:2px solid #021B4D;font-size:16px;font-weight:800;color:#021B4D;">
        <span>Order Total</span>
        <span style="font-family:monospace;">${escapeHtml(formatPrice(order.total))}</span>
      </div>
    </div>

    <div style="margin-top:22px;padding-top:14px;border-top:1px dashed #cbd5e1;font-size:11px;color:#64748b;text-align:center;">
      Thank you for shopping with ${escapeHtml(storeSettings.storeName)} · 24-Month Hardware Warranty &amp; 30-Day Easy Returns · Support: ${escapeHtml(storeSettings.supportEmail)}
    </div>
  </div>
</body>
</html>`;
}

export function OrderSlip({
  order,
  storeSettings,
  formatPrice,
  compact = false,
}: OrderSlipProps) {
  const [copiedOrderNum, setCopiedOrderNum] = useState(false);

  const paymentLabel =
    order.paymentMethod === 'Bank Transfer' ? 'Wise / NayaPay' : order.paymentMethod;

  const handleCopyOrderNumber = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopiedOrderNum(true);
      window.setTimeout(() => setCopiedOrderNum(false), 1800);
    } catch {
      // Ignore clipboard unavailability
    }
  };

  const handlePrintSlip = () => {
    const html = buildPrintableSlipHtml(order, storeSettings, formatPrice);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const win = iframe.contentWindow;
    const doc = win?.document;
    if (!win || !doc) {
      document.body.removeChild(iframe);
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    window.setTimeout(() => {
      try {
        win.focus();
        win.print();
      } finally {
        window.setTimeout(() => {
          if (iframe.parentNode) {
            iframe.parentNode.removeChild(iframe);
          }
        }, 1200);
      }
    }, 150);
  };

  const handleDownloadSlip = () => {
    const html = buildPrintableSlipHtml(order, storeSettings, formatPrice);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Order-Slip-${order.orderNumber}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Slip Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 bg-[#021B4D] px-5 py-4 text-white">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFC20E]">
            Official Order Slip
          </span>
          <h3 className="mt-0.5 font-display text-base font-bold text-white">
            {storeSettings.storeName}
          </h3>
          <p className="text-[11px] text-blue-100/85">{storeSettings.supportEmail}</p>
        </div>

        <div className="text-right">
          <button
            type="button"
            onClick={() => void handleCopyOrderNumber()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-bold text-[#FFC20E] transition-colors hover:bg-white/20"
            title="Copy Order Number"
          >
            <span>#{order.orderNumber}</span>
            {copiedOrderNum ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          </button>
          <p className="mt-1 text-[11px] text-blue-100/85">{order.placedAt}</p>
        </div>
      </div>

      {/* Confirmation Banner */}
      <div className="flex items-start gap-2.5 border-b border-emerald-100 bg-emerald-50/70 px-5 py-3 text-xs text-emerald-950">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        <div>
          <p className="font-semibold">
            Order #{order.orderNumber} Confirmed · {order.status ?? 'Processing'}
          </p>
          <p className="text-[11px] text-emerald-800">
            Issued for {order.customerName} ({order.email})
          </p>
        </div>
      </div>

      {/* Body */}
      <div className={compact ? 'space-y-4 p-4 text-xs' : 'space-y-5 p-5 text-xs'}>
        {/* Customer & Payment Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Ship To
            </p>
            <p className="mt-1 font-semibold text-slate-900">{order.customerName}</p>
            {order.phone && <p className="text-slate-600">{order.phone}</p>}
            <p className="mt-0.5 text-slate-600">{order.addressSummary}</p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Payment Method
            </p>
            <p className="mt-1 flex items-center gap-1.5 font-semibold text-slate-900">
              {order.paymentMethod === 'Stripe' ? (
                <CreditCard className="h-3.5 w-3.5 text-[#0047B3]" />
              ) : (
                <Building2 className="h-3.5 w-3.5 text-[#0047B3]" />
              )}
              <span>{paymentLabel}</span>
            </p>
            <p className="mt-0.5 text-slate-600">
              Status:{' '}
              <span className="font-semibold text-slate-900">
                {order.paymentStatus ?? 'Verified'}
              </span>
            </p>
          </div>
        </div>

        {/* Wise / NayaPay Payment Instructions */}
        {order.paymentMethod === 'Bank Transfer' && (
          <div className="space-y-1 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-800">
            <p className="font-bold text-[#0047B3]">Wise / NayaPay Transfer Instructions</p>
            <p>
              <strong>Bank / Wallet:</strong> {storeSettings.bankTransferDetails.bankName}
            </p>
            <p>
              <strong>Account Holder:</strong> {storeSettings.bankTransferDetails.accountName}
            </p>
            <p>
              <strong>Account Number:</strong>{' '}
              {storeSettings.bankTransferDetails.accountNumberMasked}
            </p>
            <p>
              <strong>Reference:</strong> {storeSettings.bankTransferDetails.routingOrIban} (Quote #
              {order.orderNumber})
            </p>
          </div>
        )}

        {/* Line Items */}
        <div className="rounded-xl border border-slate-200/90">
          <div className="border-b border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Itemized Slip ({order.items.reduce((sum, i) => sum + i.quantity, 0)} Items)
          </div>
          <ul className="divide-y divide-slate-100">
            {order.items.map((item) => (
              <li
                key={`${item.productId}-${item.variantId}`}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-950">{item.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {item.sku} · {item.variantName} · Qty {item.quantity}
                  </p>
                </div>
                <span className="shrink-0 font-mono font-semibold text-slate-950 tabular-nums">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-1 border-t border-slate-200 bg-slate-50/60 px-3.5 py-3">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Express Shipping</span>
              <span className="font-mono tabular-nums">
                {order.shippingFee === 0 ? 'FREE' : formatPrice(order.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-display text-sm font-bold text-slate-950">
              <span>Total</span>
              <span className="font-mono tabular-nums">{formatPrice(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Slip Print / Download Actions */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handlePrintSlip}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Slip</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSlip}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#0047B3]/30 bg-[#EEF4FF] px-3 py-2 text-xs font-bold text-[#0047B3] transition-colors hover:bg-[#0047B3] hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Slip</span>
          </button>
        </div>
      </div>
    </div>
  );
}
