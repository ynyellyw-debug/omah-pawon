export type Category = 'sarapan' | 'makan_siang' | 'makan_malam' | 'minuman';
export type ServiceType = 'dine_in' | 'delivery' | 'pickup';
export type PaymentMethod = 'qris' | 'ewallet' | 'va';
export type OrderStatus =
  | 'awaiting_acc'
  | 'received'
  | 'cooking'
  | 'serving'
  | 'completed'
  | 'rejected';
export type AdminAction = 'accept' | 'reject' | 'advance';

export interface MenuItem {
  id: number;
  slug: string;
  name: string;
  region: string;
  category: Category;
  description: string;
  price: number;
  calories: number;
  rating: number;
  badge: string | null;
  is_upsell: boolean;
  is_available: boolean;
}

export interface Addon {
  id: number;
  slug: string;
  name: string;
  price: number;
}

export interface MerchantConfig {
  qris_image_url: string;
  ewallet_info: string;
  bank_info: string;
}

export interface MenuResponse {
  items: MenuItem[];
  addons: Addon[];
  counts: Record<string, number>;
  merchant: MerchantConfig;
}

export interface CartItem {
  key: string;
  slug: string;
  name: string;
  category: Category;
  unitPrice: number;
  qty: number;
  spiceOrTemp: string;
  addons: { slug: string; name: string; price: number }[];
  note: string;
}

export interface QuoteResponse {
  items: {
    menu_item_id: number;
    slug: string;
    name: string;
    unit_price: number;
    qty: number;
    spice_or_temp: string;
    addons: { slug: string; name: string; price: number }[];
    addons_total: number;
    note: string;
    line_total: number;
  }[];
  subtotal: number;
  tax_amount: number;
  service_fee: number;
  discount_amount: number;
  total_amount: number;
  promo_code: string | null;
  promo_valid: boolean;
  promo_message: string | null;
}

export interface OrderRecord {
  id: number;
  order_code: string;
  service_type: ServiceType;
  table_number: number | null;
  customer_name: string;
  customer_wa: string;
  location_note: string;
  payment_method: PaymentMethod;
  payment_ref: string;
  promo_code: string | null;
  subtotal: number;
  tax_amount: number;
  service_fee: number;
  discount_amount: number;
  total_amount: number;
  status: OrderStatus;
  reject_reason: string | null;
  created_at: string;
  updated_at: string;
  paid_confirmed_at: string | null;
}

export interface OrderItemRecord {
  id: number;
  order_id: number;
  menu_item_id: number;
  item_name_snapshot: string;
  unit_price_snapshot: number;
  spice_or_temp: string;
  addons: { slug: string; name: string; price: number }[];
  addons_total: number;
  note: string;
  qty: number;
  line_total: number;
}

export interface OrderWithItems {
  order: OrderRecord;
  items: OrderItemRecord[];
  merchant?: MerchantConfig;
}

export interface AdminOrdersResponse {
  orders: OrderWithItems[];
  summary: {
    total_orders: number;
    awaiting_acc_count: number;
    confirmed_revenue: number;
  };
  counts: {
    awaiting_acc: number;
    processing: number;
    completed: number;
    rejected: number;
  };
}

export interface TableSession {
  configured: boolean;
  serviceType: ServiceType;
  tableNumber: number | null;
  customerName: string;
  customerWa: string;
  locationNote: string;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  sarapan: 'Sarapan',
  makan_siang: 'Makan Siang',
  makan_malam: 'Makan Malam',
  minuman: 'Minuman',
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  awaiting_acc: 'Menunggu ACC',
  received: 'Diterima',
  cooking: 'Dimasak',
  serving: 'Disajikan',
  completed: 'Selesai',
  rejected: 'Ditolak',
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  qris: 'QRIS Nasional (GPN)',
  ewallet: 'E-Wallet (GoPay / OVO / DANA)',
  va: 'Transfer Bank / VA (BCA / Mandiri / BRI)',
};

export const SERVICE_LABELS: Record<ServiceType, string> = {
  dine_in: 'Makan di Meja',
  delivery: 'Pesan Antar',
  pickup: 'Ambil Sendiri',
};

export const SPICE_OPTIONS = ['Tidak Pedas', 'Sedang', 'Pedas Mantap', 'Ekstra Pedas'];
export const TEMP_OPTIONS = ['Es Normal', 'Sedikit Es', 'Hangat'];
