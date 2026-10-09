/**
 * Order QR helpers.
 *
 * The QR code encodes a real verification URL so that scanning it with ANY
 * camera app opens the Nexora verification page instead of showing raw text.
 * The scanner in /scan also accepts the legacy JSON payload and a bare code.
 */

export const buildOrderQrValue = (orderId: string, orderCode: string) => {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/scan?o=${encodeURIComponent(orderId)}&c=${encodeURIComponent(orderCode)}`;
};

export interface ParsedOrderQr {
  orderId?: string;
  orderCode?: string;
}

export const parseOrderQr = (raw: string): ParsedOrderQr => {
  const text = (raw || '').trim();
  if (!text) return {};

  // 1. Verification URL
  try {
    const url = new URL(text);
    const o = url.searchParams.get('o') ?? undefined;
    const c = url.searchParams.get('c') ?? undefined;
    if (o || c) return { orderId: o, orderCode: c };
  } catch {
    // not a URL, continue
  }

  // 2. Legacy JSON payload
  try {
    const parsed = JSON.parse(text);
    if (parsed && (parsed.orderId || parsed.orderCode)) {
      return { orderId: parsed.orderId, orderCode: parsed.orderCode };
    }
  } catch {
    // not JSON, continue
  }

  // 3. Bare order code (optionally prefixed with #)
  const code = text.replace(/^#/, '');
  if (/^[a-zA-Z0-9-]{4,64}$/.test(code)) return { orderCode: code };

  return {};
};
