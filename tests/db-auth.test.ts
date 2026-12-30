import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { IncomingMessage } from 'node:http';
import {
  applyAdminOrderAction,
  createOrder,
  getAdminCounts,
  getDb,
  getOrderByCode,
  getTodaySummary,
  listAddons,
  listMenu,
} from '../api/_lib/db.ts';
import {
  ADMIN_COOKIE_NAME,
  createAdminSession,
  getValidAdminSession,
  verifyAdminPin,
} from '../api/_lib/auth.ts';
import { DomainError } from '../api/_lib/domain.ts';

function setupTempDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omah-pawon-test-'));
  const dbPath = path.join(dir, 'test.db');
  process.env.DATABASE_URL = `file:${dbPath.replace(/\\/g, '/')}`;
  process.env.ADMIN_PIN = '654321';
  return dir;
}

test('db seeds 20 menu items and 3 addons idempotently and filters cleanly', async () => {
  setupTempDb();
  await getDb();
  await getDb();

  const all = await listMenu();
  const addons = await listAddons();
  assert.equal(all.length, 20);
  assert.equal(addons.length, 3);

  const sarapan = await listMenu('sarapan');
  assert.equal(sarapan.length, 3);

  const rendang = await listMenu(undefined, 'rendang');
  assert.ok(rendang.some((m) => m.slug === 'rendang-sapi-minang'));
});

test('orders persist server-side totals, transition cleanly, and compute summary', async () => {
  setupTempDb();

  const created = await createOrder({
    service_type: 'dine_in',
    table_number: 5,
    customer_name: 'Budi Santoso',
    customer_wa: '081234567890',
    location_note: '',
    payment_method: 'qris',
    promo_code: 'MERDEKA17',
    items: [
      { slug: 'rendang-sapi-minang', qty: 1, addon_slugs: ['nasi-putih-pulen'] },
      { slug: 'es-pisang-ijo-makassar', qty: 1 },
    ],
  });

  assert.equal(created.order.status, 'awaiting_acc');
  assert.equal(created.order.total_amount, 49290);
  assert.match(created.order.order_code, /^OP-\d{4}-0001$/);

  const fetched = await getOrderByCode(created.order.order_code);
  assert.ok(fetched);
  assert.equal(fetched.items.length, 2);

  // Before accept: awaiting_acc not counted in confirmed revenue
  let summary = await getTodaySummary();
  assert.equal(summary.total_orders, 1);
  assert.equal(summary.awaiting_acc_count, 1);
  assert.equal(summary.confirmed_revenue, 0);

  // Accept order
  const accepted = await applyAdminOrderAction(created.order.order_code, 'accept');
  assert.equal(accepted.order.status, 'received');
  assert.ok(accepted.order.paid_confirmed_at);

  // Illegal double accept -> 409
  await assert.rejects(
    () => applyAdminOrderAction(created.order.order_code, 'accept'),
    (err: unknown) => err instanceof DomainError && err.status === 409
  );

  // Advance to completed
  await applyAdminOrderAction(created.order.order_code, 'advance');
  await applyAdminOrderAction(created.order.order_code, 'advance');
  const done = await applyAdminOrderAction(created.order.order_code, 'advance');
  assert.equal(done.order.status, 'completed');

  // Create rejected order
  const second = await createOrder({
    service_type: 'pickup',
    customer_name: 'Sari',
    payment_method: 'ewallet',
    items: [{ slug: 'wedang-uwuh-kraton', qty: 1 }],
  });
  const rejected = await applyAdminOrderAction(second.order.order_code, 'reject', 'Belum masuk');
  assert.equal(rejected.order.status, 'rejected');
  assert.equal(rejected.order.reject_reason, 'Belum masuk');

  summary = await getTodaySummary();
  assert.equal(summary.total_orders, 2);
  assert.equal(summary.awaiting_acc_count, 0);
  assert.equal(summary.confirmed_revenue, 49290);

  const counts = await getAdminCounts();
  assert.equal(counts.completed, 1);
  assert.equal(counts.rejected, 1);
  assert.equal(counts.awaiting_acc, 0);
});

test('auth verifies PIN and validates session cookies', async () => {
  setupTempDb();
  assert.equal(verifyAdminPin('654321'), true);
  assert.equal(verifyAdminPin('000000'), false);

  const token = await createAdminSession();
  const validReq = { headers: { cookie: `${ADMIN_COOKIE_NAME}=${token}` } } as IncomingMessage;
  const badReq = { headers: { cookie: `${ADMIN_COOKIE_NAME}=invalid` } } as IncomingMessage;

  assert.ok(await getValidAdminSession(validReq));
  assert.equal(await getValidAdminSession(badReq), null);
});
