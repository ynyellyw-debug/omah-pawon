import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import menuHandler from '../api/menu.ts';
import quoteHandler from '../api/quote.ts';
import ordersHandler from '../api/orders/index.ts';
import orderDetailHandler from '../api/orders/[code].ts';
import adminLoginHandler from '../api/admin/login.ts';
import adminOrdersHandler from '../api/admin/orders/index.ts';
import adminActionHandler from '../api/admin/orders/[code]/action.ts';
import type { ApiRequest, ApiResponse } from '../api/_lib/http.ts';

function setupEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omah-pawon-api-'));
  process.env.DATABASE_URL = `file:${path.join(dir, 'api.db').replace(/\\/g, '/')}`;
  process.env.ADMIN_PIN = '246810';
}

function mockCall(
  method: string,
  url: string,
  options: { body?: unknown; query?: Record<string, string>; cookie?: string } = {}
) {
  const headers: Record<string, string | string[]> = {};
  const req = {
    method,
    url,
    headers: options.cookie ? { cookie: options.cookie } : {},
    body: options.body,
    query: options.query ?? {},
    async *[Symbol.asyncIterator]() {},
  } as unknown as ApiRequest;

  let statusCode = 200;
  let bodyText = '';
  const res = {
    set statusCode(code: number) {
      statusCode = code;
    },
    get statusCode() {
      return statusCode;
    },
    setHeader(name: string, val: string | string[]) {
      headers[name.toLowerCase()] = val;
    },
    end(chunk?: string) {
      bodyText = chunk ?? '';
    },
  } as unknown as ApiResponse;

  return {
    req,
    res,
    result: () => ({
      status: statusCode,
      headers,
      json: bodyText ? JSON.parse(bodyText) : null,
    }),
  };
}

test('API handlers end-to-end flow: menu -> quote -> order -> admin login -> accept -> 409', async () => {
  setupEnv();

  // Menu
  const m = mockCall('GET', '/api/menu');
  await menuHandler(m.req, m.res);
  assert.equal(m.result().status, 200);
  assert.equal(m.result().json.items.length, 20);
  assert.equal(m.result().json.addons.length, 3);

  // Quote (Figma math)
  const q = mockCall('POST', '/api/quote', {
    body: {
      service_type: 'dine_in',
      promo_code: 'MERDEKA17',
      items: [
        { slug: 'rendang-sapi-minang', qty: 1, addon_slugs: ['nasi-putih-pulen'] },
        { slug: 'es-pisang-ijo-makassar', qty: 1 },
      ],
    },
  });
  await quoteHandler(q.req, q.res);
  assert.equal(q.result().status, 200);
  assert.equal(q.result().json.total_amount, 49290);

  // Invalid quote -> 400
  const badQ = mockCall('POST', '/api/quote', { body: { service_type: 'dine_in', items: [] } });
  await quoteHandler(badQ.req, badQ.res);
  assert.equal(badQ.result().status, 400);

  // Create order
  const o = mockCall('POST', '/api/orders', {
    body: {
      service_type: 'dine_in',
      table_number: 5,
      customer_name: 'Budi Santoso',
      payment_method: 'qris',
      promo_code: 'MERDEKA17',
      items: [{ slug: 'rendang-sapi-minang', qty: 1, addon_slugs: ['nasi-putih-pulen'] }],
    },
  });
  await ordersHandler(o.req, o.res);
  assert.equal(o.result().status, 201);
  const code = o.result().json.order.order_code as string;

  // Fetch order detail
  const detail = mockCall('GET', `/api/orders/${code}`, { query: { code } });
  await orderDetailHandler(detail.req, detail.res);
  assert.equal(detail.result().status, 200);
  assert.equal(detail.result().json.order.status, 'awaiting_acc');

  // Unauthenticated admin -> 401
  const unauth = mockCall('GET', '/api/admin/orders');
  await adminOrdersHandler(unauth.req, unauth.res);
  assert.equal(unauth.result().status, 401);

  // Wrong PIN -> 401
  const badLogin = mockCall('POST', '/api/admin/login', { body: { pin: '999999' } });
  await adminLoginHandler(badLogin.req, badLogin.res);
  assert.equal(badLogin.result().status, 401);

  // Correct PIN -> sets cookie
  const login = mockCall('POST', '/api/admin/login', { body: { pin: '246810' } });
  await adminLoginHandler(login.req, login.res);
  assert.equal(login.result().status, 200);
  const setCookie = String(login.result().headers['set-cookie'] ?? '');
  const cookiePair = setCookie.split(';')[0];

  // Admin lists orders
  const adminList = mockCall('GET', '/api/admin/orders', { cookie: cookiePair });
  await adminOrdersHandler(adminList.req, adminList.res);
  assert.equal(adminList.result().status, 200);
  assert.equal(adminList.result().json.orders.length, 1);

  // Admin accepts
  const acc = mockCall('POST', `/api/admin/orders/${code}/action`, {
    cookie: cookiePair,
    query: { code },
    body: { action: 'accept' },
  });
  await adminActionHandler(acc.req, acc.res);
  assert.equal(acc.result().status, 200);
  assert.equal(acc.result().json.order.status, 'received');

  // Duplicate accept -> 409
  const acc2 = mockCall('POST', `/api/admin/orders/${code}/action`, {
    cookie: cookiePair,
    query: { code },
    body: { action: 'accept' },
  });
  await adminActionHandler(acc2.req, acc2.res);
  assert.equal(acc2.result().status, 409);
});
