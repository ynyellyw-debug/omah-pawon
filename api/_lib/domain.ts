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

export interface QuoteLineInput {
  slug: string;
  qty: number;
  spice_or_temp?: string;
  addon_slugs?: string[];
  note?: string;
}

export interface QuotedLine {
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
}

export interface QuoteResult {
  items: QuotedLine[];
  subtotal: number;
  tax_amount: number;
  service_fee: number;
  discount_amount: number;
  total_amount: number;
  promo_code: string | null;
  promo_valid: boolean;
  promo_message: string | null;
}

export interface OrderValidationInput {
  service_type: string;
  table_number?: number | string | null;
  customer_name?: string | null;
  customer_wa?: string | null;
  location_note?: string | null;
  payment_method?: string | null;
}

export interface NormalizedOrderInput {
  service_type: ServiceType;
  table_number: number | null;
  customer_name: string;
  customer_wa: string;
  location_note: string;
  payment_method: PaymentMethod;
}

export class DomainError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'DomainError';
    this.status = status;
  }
}

export const TAX_RATE = 0.1;
export const DELIVERY_FEE = 10000;
export const MAX_QTY_PER_LINE = 99;

export const PROMO_CODES: Record<string, number> = {
  MERDEKA17: 0.17,
};

export const SPICE_OPTIONS = [
  'Tidak Pedas',
  'Sedang',
  'Pedas Mantap',
  'Ekstra Pedas',
] as const;

export const TEMP_OPTIONS = ['Es Normal', 'Sedikit Es', 'Hangat'] as const;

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

export const SEED_ADDONS: Addon[] = [
  { id: 1, slug: 'nasi-putih-pulen', name: 'Nasi Putih Pulen', price: 5000 },
  {
    id: 2,
    slug: 'tempe-mendoan-banyumas',
    name: 'Tempe Mendoan Banyumas (3 pcs)',
    price: 6000,
  },
  { id: 3, slug: 'kerupuk-udang-renyah', name: 'Kerupuk Udang Renyah', price: 4000 },
];

export const SEED_MENU_ITEMS: MenuItem[] = [
  // Sarapan (3)
  {
    id: 1,
    slug: 'nasi-uduk-betawi',
    name: 'Nasi Uduk Betawi Komplit',
    region: 'DKI Jakarta',
    category: 'sarapan',
    description:
      'Nasi santan harum pandan dengan telur balado, bihun goreng, tempe orek, dan sambal kacang khas Betawi.',
    price: 20000,
    calories: 510,
    rating: 4.9,
    badge: 'Sarapan',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 2,
    slug: 'bubur-ayam-cianjur',
    name: 'Bubur Ayam Cianjur',
    region: 'Jawa Barat',
    category: 'sarapan',
    description:
      'Bubur beras pulen hangat dengan suwiran ayam kampung, cakwe renyah, ati ampela, dan kaldu rempah gurih.',
    price: 18000,
    calories: 380,
    rating: 4.8,
    badge: 'Hangat',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 3,
    slug: 'lontong-sayur-padang',
    name: 'Lontong Sayur Padang',
    region: 'Sumatera Barat',
    category: 'sarapan',
    description:
      'Ketupat lembut disiram gulai nangka muda dan kacang panjang berempah lengkap dengan telur pindang dan kerupuk merah.',
    price: 19000,
    calories: 440,
    rating: 4.8,
    badge: null,
    is_upsell: false,
    is_available: true,
  },
  // Makan Siang (6)
  {
    id: 4,
    slug: 'rendang-sapi-minang',
    name: 'Rendang Daging Sapi Minang',
    region: 'Sumatera Barat',
    category: 'makan_siang',
    description:
      'Daging sapi pilihan dimasak perlahan bersama santan kental, lengkuas, serai, daun jeruk, dan racikan rempah otentik Minangkabau.',
    price: 32000,
    calories: 620,
    rating: 4.9,
    badge: 'Terlaris',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 5,
    slug: 'gulai-ayam-padang',
    name: 'Gulai Ayam Kentang Padang',
    region: 'Sumatera Barat',
    category: 'makan_siang',
    description:
      'Potongan ayam empuk dan kentang dalam kuah gulai kunyit santan kaya rempah dengan aroma daun ruku-ruku.',
    price: 28000,
    calories: 560,
    rating: 4.8,
    badge: 'Favorit',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 6,
    slug: 'rawon-surabaya',
    name: 'Rawon Daging Surabaya',
    region: 'Jawa Timur',
    category: 'makan_siang',
    description:
      'Sup daging sapi kuah hitam kluwek khas Jawa Timur dengan tauge pendek segar, telur asin, dan sambal terasi.',
    price: 26000,
    calories: 490,
    rating: 4.9,
    badge: 'Kluwek Asli',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 7,
    slug: 'ayam-bakar-taliwang',
    name: 'Ayam Bakar Taliwang Lombok',
    region: 'Nusa Tenggara Barat',
    category: 'makan_siang',
    description:
      'Ayam muda bakar bumbu merah terasi khas Lombok yang pedas gurih, disajikan bersama plecing kangkung segar.',
    price: 28000,
    calories: 530,
    rating: 4.8,
    badge: 'Pedas',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 8,
    slug: 'papeda-ikan-kuah-kuning',
    name: 'Papeda & Ikan Kuah Kuning',
    region: 'Papua & Maluku',
    category: 'makan_siang',
    description:
      'Bubur sagu papeda otentik disajikan bersama ikan tongkol segar dalam kuah kuning kunyit kemangi yang harum.',
    price: 35000,
    calories: 450,
    rating: 4.9,
    badge: 'Khas Timur',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 9,
    slug: 'soto-betawi-kuah-susu',
    name: 'Soto Betawi Kuah Susu',
    region: 'DKI Jakarta',
    category: 'makan_siang',
    description:
      'Potongan daging sapi lembut dalam kuah susu santan gurih berempah kayu manis, dilengkapi emping dan acar segar.',
    price: 27000,
    calories: 515,
    rating: 4.8,
    badge: null,
    is_upsell: false,
    is_available: true,
  },
  // Makan Malam (5)
  {
    id: 10,
    slug: 'sate-maranggi-purwakarta',
    name: 'Sate Maranggi Purwakarta',
    region: 'Jawa Barat',
    category: 'makan_malam',
    description:
      'Sate daging sapi marinasi ketumbar manis dibakar arang hingga karamel, disajikan dengan sambal tomat segar.',
    price: 30000,
    calories: 540,
    rating: 4.9,
    badge: 'Terlaris',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 11,
    slug: 'bebek-madura-hitam',
    name: 'Nasi Bebek Madura Bumbu Hitam',
    region: 'Jawa Timur',
    category: 'makan_malam',
    description:
      'Bebek goreng empuk berbalut bumbu hitam rempah khas Bangkalan yang gurih pedas, lengkap dengan sambal pencit.',
    price: 32000,
    calories: 660,
    rating: 4.9,
    badge: 'Spesial',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 12,
    slug: 'gurame-pesmol-sunda',
    name: 'Gurame Pesmol Bumbu Sunda',
    region: 'Jawa Barat',
    category: 'makan_malam',
    description:
      'Ikan gurame utuh goreng renyah disiram bumbu pesmol kuning asam pedas manis dengan kemangi dan cabai rawit.',
    price: 38000,
    calories: 580,
    rating: 4.9,
    badge: 'Menu Raja',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 13,
    slug: 'iga-bakar-sambal-matah',
    name: 'Iga Bakar Sambal Matah',
    region: 'Bali',
    category: 'makan_malam',
    description:
      'Iga sapi empuk panggang madu kecap dengan taburan sambal matah serai kecombrang segar khas Pulau Dewata.',
    price: 42000,
    calories: 710,
    rating: 4.9,
    badge: 'Favorit',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 14,
    slug: 'nasi-goreng-kecombrang',
    name: 'Nasi Goreng Kampung Kecombrang',
    region: 'Jawa Tengah',
    category: 'makan_malam',
    description:
      'Nasi goreng bumbu terasi kampung beraroma bunga kecombrang wangi dengan ayam suwir, telur mata sapi, dan acar.',
    price: 24000,
    calories: 525,
    rating: 4.7,
    badge: null,
    is_upsell: false,
    is_available: true,
  },
  // Minuman (6)
  {
    id: 15,
    slug: 'es-teler-istimewa',
    name: 'Es Teler Istimewa',
    region: 'Indonesia',
    category: 'minuman',
    description:
      'Alpukat mentega lembut, potongan nangka harum, kelapa muda, dan mutiara pandan dengan sirup santan manis segar.',
    price: 15000,
    calories: 290,
    rating: 4.9,
    badge: 'Terlaris',
    is_upsell: true,
    is_available: true,
  },
  {
    id: 16,
    slug: 'es-pisang-ijo-makassar',
    name: 'Es Pisang Ijo Makassar',
    region: 'Sulawesi Selatan',
    category: 'minuman',
    description:
      'Pisang raja berbalut adonan pandan lembut dengan bubur sumsum gurih dan siraman sirup cocopandan khas Makassar.',
    price: 16000,
    calories: 320,
    rating: 4.9,
    badge: 'Favorit',
    is_upsell: false,
    is_available: true,
  },
  {
    id: 17,
    slug: 'wedang-uwuh-kraton',
    name: 'Wedang Uwuh Kraton',
    region: 'Yogyakarta',
    category: 'minuman',
    description:
      'Minuman rempah warisan keraton: kayu secang merah alami, jahe bakar, cengkeh, kayu manis, dan gula batu.',
    price: 12000,
    calories: 95,
    rating: 4.8,
    badge: 'Herbal',
    is_upsell: true,
    is_available: true,
  },
  {
    id: 18,
    slug: 'teh-tarik-rempah',
    name: 'Teh Tarik Rempah',
    region: 'Aceh & Melayu',
    category: 'minuman',
    description:
      'Seduhan teh hitam pekat ditarik lembut bersama susu kental manis, kapulaga, dan sentuhan kayu manis harum.',
    price: 12000,
    calories: 165,
    rating: 4.8,
    badge: 'Segar',
    is_upsell: true,
    is_available: true,
  },
  {
    id: 19,
    slug: 'es-dawet-ayu',
    name: 'Es Dawet Ayu Banjarnegara',
    region: 'Jawa Tengah',
    category: 'minuman',
    description:
      'Cendol tepung beras hijau daun suji berpadu santan segar gurih dan siraman gula aren asli Banjarnegara.',
    price: 13000,
    calories: 240,
    rating: 4.8,
    badge: null,
    is_upsell: false,
    is_available: true,
  },
  {
    id: 20,
    slug: 'kopi-tubruk-gula-aren',
    name: 'Kopi Tubruk Gula Aren',
    region: 'Nusantara',
    category: 'minuman',
    description:
      'Biji kopi robusta pilihan diseduh klasik bersama gula aren organik yang menghasilkan aroma karamel mantap.',
    price: 14000,
    calories: 110,
    rating: 4.8,
    badge: null,
    is_upsell: false,
    is_available: true,
  },
];

export function computeQuote(
  items: QuoteLineInput[],
  serviceType: ServiceType,
  promoCode: string | null | undefined,
  menuBySlug: Map<string, MenuItem>,
  addonBySlug: Map<string, Addon>
): QuoteResult {
  if (!Array.isArray(items) || items.length === 0) {
    throw new DomainError(400, 'Keranjang belanja masih kosong.');
  }

  if (!['dine_in', 'delivery', 'pickup'].includes(serviceType)) {
    throw new DomainError(400, 'Tipe layanan tidak valid.');
  }

  const quotedLines: QuotedLine[] = [];
  let subtotal = 0;

  for (const line of items) {
    const slug = String(line?.slug ?? '').trim();
    const menu = menuBySlug.get(slug);
    if (!menu) {
      throw new DomainError(400, `Menu "${slug || '(kosong)'}" tidak ditemukan.`);
    }
    if (!menu.is_available) {
      throw new DomainError(400, `Menu "${menu.name}" sedang tidak tersedia.`);
    }

    const qty = Number(line?.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_LINE) {
      throw new DomainError(
        400,
        `Jumlah untuk "${menu.name}" harus bilangan bulat antara 1 dan ${MAX_QTY_PER_LINE}.`
      );
    }

    const uniqueAddonSlugs = Array.from(
      new Set(
        (Array.isArray(line?.addon_slugs) ? line.addon_slugs : [])
          .map((s) => String(s).trim())
          .filter(Boolean)
      )
    );

    const addons: { slug: string; name: string; price: number }[] = [];
    let addonsTotal = 0;
    for (const aSlug of uniqueAddonSlugs) {
      const addon = addonBySlug.get(aSlug);
      if (!addon) {
        throw new DomainError(400, `Pelengkap "${aSlug}" tidak ditemukan.`);
      }
      addons.push({ slug: addon.slug, name: addon.name, price: addon.price });
      addonsTotal += addon.price;
    }

    const defaultPref = menu.category === 'minuman' ? TEMP_OPTIONS[0] : SPICE_OPTIONS[1];
    const spiceOrTemp = String(line?.spice_or_temp ?? '').trim() || defaultPref;
    const note = String(line?.note ?? '').trim().slice(0, 200);
    const lineTotal = (menu.price + addonsTotal) * qty;

    subtotal += lineTotal;
    quotedLines.push({
      menu_item_id: menu.id,
      slug: menu.slug,
      name: menu.name,
      unit_price: menu.price,
      qty,
      spice_or_temp: spiceOrTemp,
      addons,
      addons_total: addonsTotal,
      note,
      line_total: lineTotal,
    });
  }

  const normalizedPromo = String(promoCode ?? '').trim().toUpperCase();
  let promoValid = false;
  let promoMessage: string | null = null;
  let discountAmount = 0;

  if (normalizedPromo) {
    const rate = PROMO_CODES[normalizedPromo];
    if (rate) {
      promoValid = true;
      discountAmount = Math.round(subtotal * rate);
      promoMessage = `Diskon ${Math.round(rate * 100)}% berhasil diterapkan!`;
    } else {
      promoValid = false;
      promoMessage = 'Kode promo tidak valid — coba MERDEKA17.';
    }
  }

  const taxAmount = Math.round(subtotal * TAX_RATE);
  const serviceFee = serviceType === 'delivery' ? DELIVERY_FEE : 0;
  const totalAmount = subtotal + taxAmount + serviceFee - discountAmount;

  return {
    items: quotedLines,
    subtotal,
    tax_amount: taxAmount,
    service_fee: serviceFee,
    discount_amount: discountAmount,
    total_amount: totalAmount,
    promo_code: promoValid ? normalizedPromo : null,
    promo_valid: promoValid,
    promo_message: promoMessage,
  };
}

export function validateOrderInput(input: OrderValidationInput): NormalizedOrderInput {
  const serviceType = String(input.service_type ?? '').trim() as ServiceType;
  if (!['dine_in', 'delivery', 'pickup'].includes(serviceType)) {
    throw new DomainError(400, 'Tipe layanan tidak valid.');
  }

  const customerName = String(input.customer_name ?? '').trim();
  if (!customerName || customerName.length < 2) {
    throw new DomainError(400, 'Nama pemesan minimal 2 karakter.');
  }
  if (customerName.length > 80) {
    throw new DomainError(400, 'Nama pemesan terlalu panjang.');
  }

  const customerWa = String(input.customer_wa ?? '').trim().slice(0, 30);
  const locationNote = String(input.location_note ?? '').trim().slice(0, 200);

  let tableNumber: number | null = null;
  if (serviceType === 'dine_in') {
    const parsed = Number(input.table_number);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 99) {
      throw new DomainError(400, 'Nomor meja harus berupa angka 1 sampai 99.');
    }
    tableNumber = parsed;
  } else if (serviceType === 'delivery') {
    if (!customerWa || customerWa.replace(/\D/g, '').length < 8) {
      throw new DomainError(400, 'Nomor WhatsApp wajib diisi untuk Pesan Antar.');
    }
    if (!locationNote || locationNote.length < 5) {
      throw new DomainError(400, 'Alamat pengiriman wajib diisi lengkap.');
    }
  }

  const paymentMethod = String(input.payment_method ?? '').trim() as PaymentMethod;
  if (!['qris', 'ewallet', 'va'].includes(paymentMethod)) {
    throw new DomainError(400, 'Pilih metode pembayaran terlebih dahulu.');
  }

  const finalLocation =
    locationNote ||
    (serviceType === 'dine_in'
      ? `Meja ${tableNumber} — Area Utama Omah Pawon`
      : 'Ambil di Kasir Omah Pawon');

  return {
    service_type: serviceType,
    table_number: tableNumber,
    customer_name: customerName,
    customer_wa: customerWa,
    location_note: finalLocation,
    payment_method: paymentMethod,
  };
}

export function nextOrderStatus(current: OrderStatus, action: AdminAction): OrderStatus {
  if (action === 'accept') {
    if (current !== 'awaiting_acc') {
      throw new DomainError(409, 'Hanya pesanan Menunggu ACC yang dapat diterima.');
    }
    return 'received';
  }
  if (action === 'reject') {
    if (current !== 'awaiting_acc') {
      throw new DomainError(409, 'Hanya pesanan Menunggu ACC yang dapat ditolak.');
    }
    return 'rejected';
  }
  if (action === 'advance') {
    if (current === 'received') return 'cooking';
    if (current === 'cooking') return 'serving';
    if (current === 'serving') return 'completed';
    throw new DomainError(409, `Pesanan berstatus "${STATUS_LABELS[current]}" tidak dapat dimajukan.`);
  }
  throw new DomainError(400, 'Aksi admin tidak dikenal.');
}

export function formatOrderCode(seq: number, year: number): string {
  return `OP-${year}-${String(seq).padStart(4, '0')}`;
}

export function generatePaymentRef(orderCode: string): string {
  const digits = orderCode.replace(/\D/g, '').slice(-8).padStart(8, '0');
  return `8801${digits}`;
}
