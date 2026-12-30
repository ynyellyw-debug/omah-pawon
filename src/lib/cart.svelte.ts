import type { CartItem, MenuItem, ServiceType, TableSession } from './types';
import { SPICE_OPTIONS, TEMP_OPTIONS } from './types';

const STORAGE_CART = 'omah_pawon_cart_v1';
const STORAGE_SESSION = 'omah_pawon_session_v1';
const STORAGE_PROMO = 'omah_pawon_promo_v1';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

const defaultSession: TableSession = {
  configured: false,
  serviceType: 'dine_in',
  tableNumber: 5,
  customerName: '',
  customerWa: '',
  locationNote: '',
};

class Store {
  items = $state<CartItem[]>(typeof window !== 'undefined' ? loadJson(STORAGE_CART, []) : []);
  session = $state<TableSession>(
    typeof window !== 'undefined' ? { ...defaultSession, ...loadJson(STORAGE_SESSION, {}) } : defaultSession
  );
  promoCode = $state<string>(typeof window !== 'undefined' ? loadJson(STORAGE_PROMO, '') : '');
  badgePulse = $state(0);
  toast = $state<ToastState | null>(null);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  totalQty = $derived(this.items.reduce((sum, item) => sum + item.qty, 0));
  estimatedSubtotal = $derived(
    this.items.reduce((sum, item) => {
      const addonSum = item.addons.reduce((a, b) => a + b.price, 0);
      return sum + (item.unitPrice + addonSum) * item.qty;
    }, 0)
  );

  private persistCart() {
    saveJson(STORAGE_CART, this.items);
  }

  private persistSession() {
    saveJson(STORAGE_SESSION, this.session);
  }

  setPromoCode(code: string) {
    this.promoCode = code;
    saveJson(STORAGE_PROMO, code);
  }

  setService(serviceType: ServiceType, tableNumber: number | null) {
    this.session = {
      ...this.session,
      configured: true,
      serviceType,
      tableNumber: serviceType === 'dine_in' ? tableNumber : null,
    };
    this.persistSession();
  }

  updateCustomerInfo(patch: Partial<TableSession>) {
    this.session = { ...this.session, ...patch };
    this.persistSession();
  }

  addItem(
    dish: MenuItem,
    options?: {
      qty?: number;
      spiceOrTemp?: string;
      addons?: { slug: string; name: string; price: number }[];
      note?: string;
    }
  ) {
    const qty = Math.max(1, Math.min(99, Math.round(options?.qty ?? 1)));
    const spiceOrTemp =
      options?.spiceOrTemp || (dish.category === 'minuman' ? TEMP_OPTIONS[0] : SPICE_OPTIONS[1]);
    const addons = [...(options?.addons ?? [])].sort((a, b) => a.slug.localeCompare(b.slug));
    const note = (options?.note ?? '').trim();
    const key = JSON.stringify([dish.slug, spiceOrTemp, addons.map((a) => a.slug), note]);

    const idx = this.items.findIndex((item) => item.key === key);
    if (idx >= 0) {
      const nextQty = Math.min(99, this.items[idx].qty + qty);
      this.items[idx] = { ...this.items[idx], qty: nextQty };
    } else {
      this.items.push({
        key,
        slug: dish.slug,
        name: dish.name,
        category: dish.category,
        unitPrice: dish.price,
        qty,
        spiceOrTemp,
        addons,
        note,
      });
    }

    this.persistCart();
    this.badgePulse += 1;
    this.showToast(`${dish.name} ditambahkan ke keranjang!`, 'success');
  }

  updateQty(key: string, nextQty: number) {
    if (nextQty <= 0) {
      this.removeItem(key);
      return;
    }
    const idx = this.items.findIndex((item) => item.key === key);
    if (idx >= 0) {
      this.items[idx] = { ...this.items[idx], qty: Math.min(99, nextQty) };
      this.persistCart();
    }
  }

  removeItem(key: string) {
    this.items = this.items.filter((item) => item.key !== key);
    this.persistCart();
  }

  clearCart() {
    this.items = [];
    this.promoCode = '';
    this.persistCart();
    saveJson(STORAGE_PROMO, '');
  }

  showToast(message: string, tone: 'success' | 'error' = 'success') {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toast = { id: Date.now(), message, tone };
    this.toastTimer = setTimeout(() => {
      this.toast = null;
    }, 2800);
  }
}

export const store = new Store();
