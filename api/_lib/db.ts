import fs from 'node:fs';
import path from 'node:path';
import type { InValue } from '@libsql/client';
import pg from 'pg';
import {
  DomainError,
  SEED_ADDONS,
  SEED_MENU_ITEMS,
  computeQuote,
  formatOrderCode,
  generatePaymentRef,
  nextOrderStatus,
  validateOrderInput,
  type Addon,
  type AdminAction,
  type Category,
  type MenuItem,
  type OrderStatus,
  type OrderValidationInput,
  type PaymentMethod,
  type QuoteLineInput,
  type ServiceType,
} from './domain.js';

const { Pool } = pg;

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
}

export interface AdminSummary {
  total_orders: number;
  awaiting_acc_count: number;
  confirmed_revenue: number;
}

export interface MerchantConfig {
  qris_image_url: string;
  ewallet_info: string;
  bank_info: string;
}

interface SqlDriver {
  kind: 'postgres' | 'libsql';
  query(sql: string, params?: unknown[]): Promise<Record<string, unknown>[]>;
  execute(sql: string, params?: unknown[]): Promise<void>;
}

let cachedUrl = '';
let cachedDriver: SqlDriver | null = null;
let initPromise: Promise<void> | null = null;

function toPgSql(sql: string): string {
  let index = 0;
  let inSingleQuote = false;
  let out = '';
  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i += 1;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === '?' && !inSingleQuote) {
      index += 1;
      out += `$${index}`;
    } else {
      out += ch;
    }
  }
  return out;
}

async function createDriver(): Promise<{ driver: SqlDriver; url: string }> {
  const rawUrl = (process.env.DATABASE_URL ?? '').trim();
  if (!rawUrl && process.env.VERCEL === '1') {
    throw new DomainError(
      500,
      'DATABASE_URL belum dikonfigurasi di Vercel Environment Variables.'
    );
  }
  if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
    throw new DomainError(
      500,
      'Format DATABASE_URL salah: harus diawali postgresql:// (Transaction pooler port 6543), bukan https://.'
    );
  }
  const url = rawUrl || 'file:./data/omah_pawon.db';

  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    const isLocal = url.includes('localhost') || url.includes('127.0.0.1');
    const pool = new Pool({
      connectionString: url,
      max: 3,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
    const driver: SqlDriver = {
      kind: 'postgres',
      async query(sql, params = []) {
        const res = await pool.query(toPgSql(sql), params);
        return res.rows as Record<string, unknown>[];
      },
      async execute(sql, params = []) {
        await pool.query(toPgSql(sql), params);
      },
    };
    return { driver, url };
  }

  if (url.startsWith('file:')) {
    const filePath = url.slice('file:'.length);
    if (filePath && filePath !== ':memory:') {
      const dir = path.dirname(path.resolve(filePath));
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const { createClient } = await import('@libsql/client');
  const client = createClient({
    url,
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  });

  const driver: SqlDriver = {
    kind: 'libsql',
    async query(sql, params = []) {
      const res = await client.execute({
        sql,
        args: params as InValue[],
      });
      return res.rows.map((row) => {
        const obj: Record<string, unknown> = {};
        for (const col of res.columns) {
          obj[col] = row[col];
        }
        return obj;
      });
    },
    async execute(sql, params = []) {
      await client.execute({
        sql,
        args: params as InValue[],
      });
    },
  };
  return { driver, url };
}

export async function getDb(): Promise<SqlDriver> {
  const targetUrl = (process.env.DATABASE_URL ?? '').trim() || 'file:./data/omah_pawon.db';
  if (!cachedDriver || cachedUrl !== targetUrl) {
    const created = await createDriver();
    cachedDriver = created.driver;
    cachedUrl = created.url;
    initPromise = null;
  }
  if (!initPromise) {
    initPromise = ensureSchema(cachedDriver).catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
  return cachedDriver;
}

export async function ensureSchema(db: SqlDriver): Promise<void> {
  const isPg = db.kind === 'postgres';
  const autoPk = isPg ? 'BIGSERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  const fkOrderId = isPg ? 'BIGINT' : 'INTEGER';

  await db.execute(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      region TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('sarapan', 'makan_siang', 'makan_malam', 'minuman')),
      description TEXT NOT NULL,
      price INTEGER NOT NULL,
      calories INTEGER NOT NULL,
      rating REAL NOT NULL,
      badge TEXT,
      is_upsell INTEGER NOT NULL DEFAULT 0,
      is_available INTEGER NOT NULL DEFAULT 1
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS addons (
      id INTEGER PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      price INTEGER NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS orders (
      id ${autoPk},
      order_code TEXT UNIQUE NOT NULL,
      service_type TEXT NOT NULL CHECK (service_type IN ('dine_in', 'delivery', 'pickup')),
      table_number INTEGER,
      customer_name TEXT NOT NULL,
      customer_wa TEXT NOT NULL DEFAULT '',
      location_note TEXT NOT NULL,
      payment_method TEXT NOT NULL CHECK (payment_method IN ('qris', 'ewallet', 'va')),
      payment_ref TEXT NOT NULL,
      promo_code TEXT,
      subtotal INTEGER NOT NULL,
      tax_amount INTEGER NOT NULL,
      service_fee INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL,
      total_amount INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('awaiting_acc', 'received', 'cooking', 'serving', 'completed', 'rejected')),
      reject_reason TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      paid_confirmed_at TEXT
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS order_items (
      id ${autoPk},
      order_id ${fkOrderId} NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      menu_item_id INTEGER NOT NULL REFERENCES menu_items(id),
      item_name_snapshot TEXT NOT NULL,
      unit_price_snapshot INTEGER NOT NULL,
      spice_or_temp TEXT NOT NULL,
      addons_json TEXT NOT NULL,
      addons_total INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      qty INTEGER NOT NULL,
      line_total INTEGER NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    )
  `);

  for (const addon of SEED_ADDONS) {
    const sql = isPg
      ? 'INSERT INTO addons (id, slug, name, price) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO NOTHING'
      : 'INSERT OR IGNORE INTO addons (id, slug, name, price) VALUES (?, ?, ?, ?)';
    await db.execute(sql, [addon.id, addon.slug, addon.name, addon.price]);
  }

  for (const item of SEED_MENU_ITEMS) {
    const sql = isPg
      ? 'INSERT INTO menu_items (id, slug, name, region, category, description, price, calories, rating, badge, is_upsell, is_available) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING'
      : 'INSERT OR IGNORE INTO menu_items (id, slug, name, region, category, description, price, calories, rating, badge, is_upsell, is_available) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
    await db.execute(sql, [
      item.id,
      item.slug,
      item.name,
      item.region,
      item.category,
      item.description,
      item.price,
      item.calories,
      item.rating,
      item.badge,
      item.is_upsell ? 1 : 0,
      item.is_available ? 1 : 0,
    ]);
  }
}

function mapMenuItem(row: Record<string, unknown>): MenuItem {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    region: String(row.region),
    category: String(row.category) as Category,
    description: String(row.description),
    price: Number(row.price),
    calories: Number(row.calories),
    rating: Number(row.rating),
    badge: row.badge == null ? null : String(row.badge),
    is_upsell: Number(row.is_upsell) === 1,
    is_available: Number(row.is_available) === 1,
  };
}

function mapAddon(row: Record<string, unknown>): Addon {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    price: Number(row.price),
  };
}

function mapOrder(row: Record<string, unknown>): OrderRecord {
  return {
    id: Number(row.id),
    order_code: String(row.order_code),
    service_type: String(row.service_type) as ServiceType,
    table_number: row.table_number == null ? null : Number(row.table_number),
    customer_name: String(row.customer_name),
    customer_wa: String(row.customer_wa ?? ''),
    location_note: String(row.location_note),
    payment_method: String(row.payment_method) as PaymentMethod,
    payment_ref: String(row.payment_ref),
    promo_code: row.promo_code == null ? null : String(row.promo_code),
    subtotal: Number(row.subtotal),
    tax_amount: Number(row.tax_amount),
    service_fee: Number(row.service_fee),
    discount_amount: Number(row.discount_amount),
    total_amount: Number(row.total_amount),
    status: String(row.status) as OrderStatus,
    reject_reason: row.reject_reason == null ? null : String(row.reject_reason),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    paid_confirmed_at: row.paid_confirmed_at == null ? null : String(row.paid_confirmed_at),
  };
}

function mapOrderItem(row: Record<string, unknown>): OrderItemRecord {
  let addons: { slug: string; name: string; price: number }[] = [];
  try {
    const parsed = JSON.parse(String(row.addons_json ?? '[]'));
    if (Array.isArray(parsed)) addons = parsed;
  } catch {
    addons = [];
  }
  return {
    id: Number(row.id),
    order_id: Number(row.order_id),
    menu_item_id: Number(row.menu_item_id),
    item_name_snapshot: String(row.item_name_snapshot),
    unit_price_snapshot: Number(row.unit_price_snapshot),
    spice_or_temp: String(row.spice_or_temp),
    addons,
    addons_total: Number(row.addons_total),
    note: String(row.note ?? ''),
    qty: Number(row.qty),
    line_total: Number(row.line_total),
  };
}

export async function listMenu(category?: string, query?: string): Promise<MenuItem[]> {
  const db = await getDb();
  const rows = await db.query('SELECT * FROM menu_items ORDER BY id ASC');
  let items = rows.map(mapMenuItem);

  const cat = String(category ?? '').trim();
  if (cat && cat !== 'all') {
    items = items.filter((item) => item.category === cat);
  }

  const q = String(query ?? '').trim().toLowerCase();
  if (q) {
    items = items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }

  return items;
}

export async function listAddons(): Promise<Addon[]> {
  const db = await getDb();
  const rows = await db.query('SELECT * FROM addons ORDER BY id ASC');
  return rows.map(mapAddon);
}

export async function getMenuCounts(): Promise<Record<string, number>> {
  const all = await listMenu();
  const counts: Record<string, number> = {
    all: all.length,
    sarapan: 0,
    makan_siang: 0,
    makan_malam: 0,
    minuman: 0,
  };
  for (const item of all) {
    counts[item.category] = (counts[item.category] ?? 0) + 1;
  }
  return counts;
}

export async function createQuote(
  items: QuoteLineInput[],
  serviceType: ServiceType,
  promoCode?: string | null
) {
  const [menuItems, addons] = await Promise.all([listMenu(), listAddons()]);
  return computeQuote(
    items,
    serviceType,
    promoCode,
    new Map(menuItems.map((m) => [m.slug, m])),
    new Map(addons.map((a) => [a.slug, a]))
  );
}

export async function createOrder(
  payload: OrderValidationInput & { items: QuoteLineInput[]; promo_code?: string | null }
): Promise<OrderWithItems> {
  const db = await getDb();
  const normalized = validateOrderInput(payload);
  const [menuItems, addons] = await Promise.all([listMenu(), listAddons()]);
  const quote = computeQuote(
    payload.items,
    normalized.service_type,
    payload.promo_code,
    new Map(menuItems.map((m) => [m.slug, m])),
    new Map(addons.map((a) => [a.slug, a]))
  );

  const now = new Date().toISOString();
  const year = new Date().getFullYear();

  let insertedOrder: OrderRecord | null = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const seqRows = await db.query('SELECT COALESCE(MAX(id), 0) AS max_id FROM orders');
    const nextSeq = Number(seqRows[0]?.max_id ?? 0) + 1 + attempt;
    const orderCode = formatOrderCode(nextSeq, year);
    const paymentRef = generatePaymentRef(orderCode);

    try {
      const rows = await db.query(
        `INSERT INTO orders (
          order_code, service_type, table_number, customer_name, customer_wa, location_note,
          payment_method, payment_ref, promo_code, subtotal, tax_amount, service_fee,
          discount_amount, total_amount, status, reject_reason, created_at, updated_at, paid_confirmed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING *`,
        [
          orderCode,
          normalized.service_type,
          normalized.table_number,
          normalized.customer_name,
          normalized.customer_wa,
          normalized.location_note,
          normalized.payment_method,
          paymentRef,
          quote.promo_code,
          quote.subtotal,
          quote.tax_amount,
          quote.service_fee,
          quote.discount_amount,
          quote.total_amount,
          'awaiting_acc',
          null,
          now,
          now,
          null,
        ]
      );
      insertedOrder = mapOrder(rows[0]);
      break;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt === 4 || !msg.toLowerCase().includes('unique')) {
        throw err;
      }
    }
  }

  if (!insertedOrder) {
    throw new DomainError(500, 'Gagal membuat kode pesanan.');
  }

  const insertedItems: OrderItemRecord[] = [];
  for (const line of quote.items) {
    const rows = await db.query(
      `INSERT INTO order_items (
        order_id, menu_item_id, item_name_snapshot, unit_price_snapshot,
        spice_or_temp, addons_json, addons_total, note, qty, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      RETURNING *`,
      [
        insertedOrder.id,
        line.menu_item_id,
        line.name,
        line.unit_price,
        line.spice_or_temp,
        JSON.stringify(line.addons),
        line.addons_total,
        line.note,
        line.qty,
        line.line_total,
      ]
    );
    insertedItems.push(mapOrderItem(rows[0]));
  }

  return { order: insertedOrder, items: insertedItems };
}

export async function getOrderByCode(orderCode: string): Promise<OrderWithItems | null> {
  const db = await getDb();
  const code = String(orderCode ?? '').trim().toUpperCase();
  if (!code) return null;

  const orderRows = await db.query('SELECT * FROM orders WHERE order_code = ?', [code]);
  if (orderRows.length === 0) return null;

  const order = mapOrder(orderRows[0]);
  const itemRows = await db.query(
    'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC',
    [order.id]
  );
  return { order, items: itemRows.map(mapOrderItem) };
}

export async function listAdminOrders(statusFilter?: string): Promise<OrderWithItems[]> {
  const db = await getDb();
  let orderRows: Record<string, unknown>[];

  const filter = String(statusFilter ?? '').trim();
  if (filter === 'processing') {
    orderRows = await db.query(
      "SELECT * FROM orders WHERE status IN ('received', 'cooking', 'serving') ORDER BY id DESC"
    );
  } else if (filter && filter !== 'all') {
    orderRows = await db.query('SELECT * FROM orders WHERE status = ? ORDER BY id DESC', [filter]);
  } else {
    orderRows = await db.query('SELECT * FROM orders ORDER BY id DESC');
  }

  if (orderRows.length === 0) return [];
  const orders = orderRows.map(mapOrder);
  const placeholders = orders.map(() => '?').join(',');
  const itemRows = await db.query(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
    orders.map((o) => o.id)
  );

  const itemsByOrder = new Map<number, OrderItemRecord[]>();
  for (const row of itemRows) {
    const item = mapOrderItem(row);
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push(item);
    itemsByOrder.set(item.order_id, list);
  }

  return orders.map((order) => ({
    order,
    items: itemsByOrder.get(order.id) ?? [],
  }));
}

export async function getAdminCounts(): Promise<Record<string, number>> {
  const db = await getDb();
  const rows = await db.query('SELECT status, COUNT(*) AS cnt FROM orders GROUP BY status');
  const raw: Record<string, number> = {};
  for (const row of rows) {
    raw[String(row.status)] = Number(row.cnt);
  }
  return {
    awaiting_acc: raw.awaiting_acc ?? 0,
    processing: (raw.received ?? 0) + (raw.cooking ?? 0) + (raw.serving ?? 0),
    completed: raw.completed ?? 0,
    rejected: raw.rejected ?? 0,
  };
}

export async function getTodaySummary(): Promise<AdminSummary> {
  const db = await getDb();
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const rows = await db.query(
    'SELECT status, total_amount, created_at FROM orders WHERE created_at LIKE ?',
    [`${todayPrefix}%`]
  );

  let totalOrders = 0;
  let awaitingAcc = 0;
  let confirmedRevenue = 0;
  for (const row of rows) {
    totalOrders += 1;
    const status = String(row.status);
    if (status === 'awaiting_acc') {
      awaitingAcc += 1;
    } else if (['received', 'cooking', 'serving', 'completed'].includes(status)) {
      confirmedRevenue += Number(row.total_amount);
    }
  }

  return {
    total_orders: totalOrders,
    awaiting_acc_count: awaitingAcc,
    confirmed_revenue: confirmedRevenue,
  };
}

export async function applyAdminOrderAction(
  orderCode: string,
  action: AdminAction,
  reason?: string | null
): Promise<OrderWithItems> {
  const db = await getDb();
  const existing = await getOrderByCode(orderCode);
  if (!existing) {
    throw new DomainError(404, 'Pesanan tidak ditemukan.');
  }

  const nextStatus = nextOrderStatus(existing.order.status, action);
  const now = new Date().toISOString();
  const paidConfirmedAt =
    action === 'accept' ? now : existing.order.paid_confirmed_at;
  const rejectReason =
    action === 'reject'
      ? String(reason ?? '').trim().slice(0, 200) || 'Pembayaran belum dapat dikonfirmasi oleh admin.'
      : existing.order.reject_reason;

  const updatedRows = await db.query(
    `UPDATE orders
     SET status = ?, paid_confirmed_at = ?, reject_reason = ?, updated_at = ?
     WHERE order_code = ? AND status = ?
     RETURNING *`,
    [nextStatus, paidConfirmedAt, rejectReason, now, existing.order.order_code, existing.order.status]
  );

  if (updatedRows.length === 0) {
    throw new DomainError(409, 'Status pesanan sudah berubah. Silakan muat ulang.');
  }

  return {
    order: mapOrder(updatedRows[0]),
    items: existing.items,
  };
}

export function getMerchantConfig(): MerchantConfig {
  return {
    qris_image_url: (process.env.QRIS_IMAGE_URL ?? '').trim(),
    ewallet_info:
      (process.env.MERCHANT_EWALLET_INFO ?? '').trim() ||
      'GoPay / OVO / DANA: 0812-3456-7890 (a.n. Omah Pawon)',
    bank_info:
      (process.env.MERCHANT_BANK_INFO ?? '').trim() ||
      'BCA 1234-5678-90 / Mandiri 1400-0012-3456-7 (a.n. Omah Pawon)',
  };
}
