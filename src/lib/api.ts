import type {
  AdminAction,
  AdminOrdersResponse,
  CartItem,
  MenuResponse,
  OrderWithItems,
  PaymentMethod,
  QuoteResponse,
  ServiceType,
} from './types';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.error || `Permintaan gagal (${res.status}).`);
  }
  return data as T;
}

export function fetchMenu(category = 'all', q = ''): Promise<MenuResponse> {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.set('category', category);
  if (q.trim()) params.set('q', q.trim());
  const qs = params.toString();
  return requestJson<MenuResponse>(`/api/menu${qs ? `?${qs}` : ''}`);
}

export function fetchQuote(
  items: CartItem[],
  serviceType: ServiceType,
  promoCode: string
): Promise<QuoteResponse> {
  return requestJson<QuoteResponse>('/api/quote', {
    method: 'POST',
    body: JSON.stringify({
      service_type: serviceType,
      promo_code: promoCode.trim() || null,
      items: items.map((item) => ({
        slug: item.slug,
        qty: item.qty,
        spice_or_temp: item.spiceOrTemp,
        addon_slugs: item.addons.map((a) => a.slug),
        note: item.note,
      })),
    }),
  });
}

export function submitOrder(payload: {
  service_type: ServiceType;
  table_number: number | null;
  customer_name: string;
  customer_wa: string;
  location_note: string;
  payment_method: PaymentMethod;
  promo_code: string;
  items: CartItem[];
}): Promise<OrderWithItems> {
  return requestJson<OrderWithItems>('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      service_type: payload.service_type,
      table_number: payload.table_number,
      customer_name: payload.customer_name,
      customer_wa: payload.customer_wa,
      location_note: payload.location_note,
      payment_method: payload.payment_method,
      promo_code: payload.promo_code.trim() || null,
      items: payload.items.map((item) => ({
        slug: item.slug,
        qty: item.qty,
        spice_or_temp: item.spiceOrTemp,
        addon_slugs: item.addons.map((a) => a.slug),
        note: item.note,
      })),
    }),
  });
}

export function fetchOrder(orderCode: string): Promise<OrderWithItems> {
  return requestJson<OrderWithItems>(`/api/orders/${encodeURIComponent(orderCode)}`);
}

export function adminMe(): Promise<{ authenticated: boolean }> {
  return requestJson<{ authenticated: boolean }>('/api/admin/me');
}

export function adminLogin(pin: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ pin }),
  });
}

export function adminLogout(): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/admin/logout', {
    method: 'POST',
  });
}

export function fetchAdminOrders(status = 'awaiting_acc'): Promise<AdminOrdersResponse> {
  return requestJson<AdminOrdersResponse>(
    `/api/admin/orders?status=${encodeURIComponent(status)}`
  );
}

export function sendAdminAction(
  orderCode: string,
  action: AdminAction,
  reason?: string
): Promise<OrderWithItems> {
  return requestJson<OrderWithItems>(
    `/api/admin/orders/${encodeURIComponent(orderCode)}/action`,
    {
      method: 'POST',
      body: JSON.stringify({ action, reason }),
    }
  );
}
