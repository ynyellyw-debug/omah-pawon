import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DomainError,
  SEED_ADDONS,
  SEED_MENU_ITEMS,
  computeQuote,
  formatOrderCode,
  nextOrderStatus,
  validateOrderInput,
} from '../api/_lib/domain.ts';

const menuMap = new Map(SEED_MENU_ITEMS.map((m) => [m.slug, m]));
const addonMap = new Map(SEED_ADDONS.map((a) => [a.slug, a]));

test('seed menu matches Figma category counts (20 items, 3 addons)', () => {
  assert.equal(SEED_MENU_ITEMS.length, 20);
  assert.equal(SEED_ADDONS.length, 3);
  const counts = SEED_MENU_ITEMS.reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + 1;
    return acc;
  }, {});
  assert.deepEqual(counts, {
    sarapan: 3,
    makan_siang: 6,
    makan_malam: 5,
    minuman: 6,
  });
});

test('computeQuote matches Figma example calculation with MERDEKA17', () => {
  const quote = computeQuote(
    [
      { slug: 'rendang-sapi-minang', qty: 1, addon_slugs: ['nasi-putih-pulen'] },
      { slug: 'es-pisang-ijo-makassar', qty: 1 },
    ],
    'dine_in',
    '  merdeka17 ',
    menuMap,
    addonMap
  );
  assert.equal(quote.subtotal, 53000);
  assert.equal(quote.tax_amount, 5300);
  assert.equal(quote.service_fee, 0);
  assert.equal(quote.discount_amount, 9010);
  assert.equal(quote.total_amount, 49290);
  assert.equal(quote.promo_valid, true);
  assert.equal(quote.promo_code, 'MERDEKA17');
});

test('computeQuote handles invalid promo and delivery fee', () => {
  const quote = computeQuote(
    [{ slug: 'sate-maranggi-purwakarta', qty: 2 }],
    'delivery',
    'KODE-SALAH',
    menuMap,
    addonMap
  );
  assert.equal(quote.subtotal, 60000);
  assert.equal(quote.tax_amount, 6000);
  assert.equal(quote.service_fee, 10000);
  assert.equal(quote.discount_amount, 0);
  assert.equal(quote.total_amount, 76000);
  assert.equal(quote.promo_valid, false);
  assert.match(quote.promo_message ?? '', /MERDEKA17/);
});

test('computeQuote deduplicates add-ons and rejects invalid inputs', () => {
  const dedup = computeQuote(
    [
      {
        slug: 'rawon-surabaya',
        qty: 1,
        addon_slugs: ['kerupuk-udang-renyah', 'kerupuk-udang-renyah'],
      },
    ],
    'pickup',
    null,
    menuMap,
    addonMap
  );
  assert.equal(dedup.items[0].addons.length, 1);
  assert.equal(dedup.subtotal, 30000);

  assert.throws(
    () => computeQuote([], 'dine_in', null, menuMap, addonMap),
    (err: unknown) => err instanceof DomainError && err.status === 400
  );
  assert.throws(
    () => computeQuote([{ slug: 'tidak-ada', qty: 1 }], 'dine_in', null, menuMap, addonMap),
    (err: unknown) => err instanceof DomainError && err.status === 400
  );
  assert.throws(
    () => computeQuote([{ slug: 'rawon-surabaya', qty: 0 }], 'dine_in', null, menuMap, addonMap),
    (err: unknown) => err instanceof DomainError && err.status === 400
  );
  assert.throws(
    () => computeQuote([{ slug: 'rawon-surabaya', qty: 100 }], 'dine_in', null, menuMap, addonMap),
    (err: unknown) => err instanceof DomainError && err.status === 400
  );
  assert.throws(
    () =>
      computeQuote(
        [{ slug: 'rawon-surabaya', qty: 1, addon_slugs: ['addon-gaib'] }],
        'dine_in',
        null,
        menuMap,
        addonMap
      ),
    (err: unknown) => err instanceof DomainError && err.status === 400
  );
});

test('validateOrderInput enforces table number and delivery fields', () => {
  assert.throws(
    () =>
      validateOrderInput({
        service_type: 'dine_in',
        table_number: 0,
        customer_name: 'Budi',
        payment_method: 'qris',
      }),
    (err: unknown) => err instanceof DomainError && err.status === 400
  );
  assert.throws(
    () =>
      validateOrderInput({
        service_type: 'dine_in',
        table_number: 100,
        customer_name: 'Budi',
        payment_method: 'qris',
      }),
    (err: unknown) => err instanceof DomainError && err.status === 400
  );
  assert.throws(
    () =>
      validateOrderInput({
        service_type: 'delivery',
        customer_name: 'Sari',
        customer_wa: '',
        location_note: 'Jl. Merdeka 1',
        payment_method: 'ewallet',
      }),
    (err: unknown) => err instanceof DomainError && err.status === 400
  );
  const pickup = validateOrderInput({
    service_type: 'pickup',
    customer_name: 'Andi',
    customer_wa: '',
    payment_method: 'va',
  });
  assert.equal(pickup.table_number, null);
  assert.equal(pickup.service_type, 'pickup');
});

test('nextOrderStatus enforces valid state machine and returns 409 on illegal transitions', () => {
  assert.equal(nextOrderStatus('awaiting_acc', 'accept'), 'received');
  assert.equal(nextOrderStatus('awaiting_acc', 'reject'), 'rejected');
  assert.equal(nextOrderStatus('received', 'advance'), 'cooking');
  assert.equal(nextOrderStatus('cooking', 'advance'), 'serving');
  assert.equal(nextOrderStatus('serving', 'advance'), 'completed');

  for (const [status, action] of [
    ['awaiting_acc', 'advance'],
    ['cooking', 'accept'],
    ['received', 'reject'],
    ['completed', 'advance'],
    ['rejected', 'accept'],
  ] as const) {
    assert.throws(
      () => nextOrderStatus(status, action),
      (err: unknown) => err instanceof DomainError && err.status === 409
    );
  }
});

test('formatOrderCode pads sequence to 4 digits', () => {
  assert.equal(formatOrderCode(1, 2026), 'OP-2026-0001');
  assert.equal(formatOrderCode(842, 2026), 'OP-2026-0842');
});
