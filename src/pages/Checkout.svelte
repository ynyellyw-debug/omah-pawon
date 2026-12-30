<script lang="ts">
  import { fly } from 'svelte/transition';
  import Icon from '../components/Icon.svelte';
  import { fetchMenu, fetchQuote, submitOrder } from '../lib/api';
  import { store } from '../lib/cart.svelte';
  import { formatRupiah } from '../lib/format';
  import {
    PAYMENT_LABELS,
    type MerchantConfig,
    type PaymentMethod,
    type QuoteResponse,
    type ServiceType,
  } from '../lib/types';

  interface Props {
    onNavigate: (path: string) => void;
  }

  let { onNavigate }: Props = $props();

  let serviceType = $state<ServiceType>(store.session.serviceType || 'dine_in');
  let tableNumber = $state(String(store.session.tableNumber ?? 5));
  let customerName = $state(store.session.customerName || '');
  let customerWa = $state(store.session.customerWa || '');
  let locationNote = $state(store.session.locationNote || '');
  let paymentMethod = $state<PaymentMethod>('qris');

  let quote = $state<QuoteResponse | null>(null);
  let merchant = $state<MerchantConfig>({
    qris_image_url: '',
    ewallet_info: 'GoPay / OVO / DANA: 0812-3456-7890 (a.n. Omah Pawon)',
    bank_info: 'BCA 1234-5678-90 / Mandiri 1400-0012-3456-7 (a.n. Omah Pawon)',
  });
  let submitting = $state(false);
  let errorMsg = $state('');
  let fieldErrors = $state<{
    name?: string;
    wa?: string;
    table?: string;
    addr?: string;
  }>({});

  $effect(() => {
    void fetchMenu('all')
      .then((res) => {
        merchant = res.merchant;
      })
      .catch(() => {});
  });

  $effect(() => {
    if (store.items.length === 0) return;
    void fetchQuote(store.items, serviceType, store.promoCode)
      .then((res) => {
        quote = res;
      })
      .catch(() => {});
  });

  function switchService(mode: ServiceType) {
    serviceType = mode;
    store.setService(mode, mode === 'dine_in' ? Number(tableNumber) || 5 : null);
  }

  async function handleConfirmPaid() {
    errorMsg = '';
    fieldErrors = {};
    if (store.items.length === 0) {
      errorMsg = 'Keranjang Anda kosong.';
      return;
    }

    const nextErrors: typeof fieldErrors = {};
    const parsedTable = Number(tableNumber);
    if (serviceType === 'dine_in' && (!Number.isInteger(parsedTable) || parsedTable < 1 || parsedTable > 99)) {
      nextErrors.table = 'Masukkan nomor meja 1 sampai 99.';
    }
    if (customerName.trim().length < 2) {
      nextErrors.name = 'Nama pemesan minimal 2 karakter.';
    }
    if (serviceType === 'delivery' && customerWa.replace(/\D/g, '').length < 8) {
      nextErrors.wa = 'Nomor WhatsApp wajib diisi untuk Pesan Antar.';
    }
    if (serviceType === 'delivery' && locationNote.trim().length < 5) {
      nextErrors.addr = 'Alamat pengiriman wajib diisi lengkap.';
    }
    if (Object.keys(nextErrors).length > 0) {
      fieldErrors = nextErrors;
      errorMsg = 'Periksa kembali kolom bertanda merah.';
      return;
    }

    submitting = true;
    try {
      store.updateCustomerInfo({
        serviceType,
        tableNumber: serviceType === 'dine_in' ? parsedTable : null,
        customerName: customerName.trim(),
        customerWa: customerWa.trim(),
        locationNote: locationNote.trim(),
      });

      const created = await submitOrder({
        service_type: serviceType,
        table_number: serviceType === 'dine_in' ? parsedTable : null,
        customer_name: customerName.trim(),
        customer_wa: customerWa.trim(),
        location_note: locationNote.trim(),
        payment_method: paymentMethod,
        promo_code: store.promoCode,
        items: store.items,
      });

      store.clearCart();
      store.showToast(`Pesanan ${created.order.order_code} dikirim`, 'success');
      onNavigate(`/pesanan/${created.order.order_code}`);
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : 'Gagal mengirim pesanan.';
    } finally {
      submitting = false;
    }
  }
</script>

<section class="relative z-20 mx-auto max-w-[1320px] px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
  <button type="button" onclick={() => onNavigate('/keranjang')} class="btn-secondary !px-4 !py-2 !text-xs">
    <Icon name="arrow-left" class="h-3.5 w-3.5" />
    Kembali ke Keranjang
  </button>

  <h1 class="mt-4 font-display text-3xl font-semibold text-[var(--color-ink)] sm:text-4xl">
    Transaksi &amp; Pembayaran
  </h1>

  {#if store.items.length === 0}
    <div class="surface-card mt-6 max-w-lg p-8 text-center">
      <p class="font-medium text-[var(--color-ink)]">Tidak ada item untuk dibayar.</p>
      <button type="button" onclick={() => onNavigate('/')} class="btn-primary mt-4">
        Kembali ke Menu
      </button>
    </div>
  {:else}
    <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_0.95fr]">
      <div class="flex flex-col gap-6">
        <div in:fly={{ y: 14, duration: 240 }} class="surface-card p-6">
          <h2 class="font-display text-xl font-semibold text-[var(--color-ink)]">
            1. Layanan &amp; Data Pemesan
          </h2>

          <div class="mt-4 flex flex-wrap gap-2">
            {#each [
              { id: 'dine_in', label: 'Makan di Meja (Gratis)' },
              { id: 'delivery', label: 'Pesan Antar (Rp 10.000)' },
              { id: 'pickup', label: 'Ambil Sendiri' },
            ] as opt}
              <button
                type="button"
                onclick={() => switchService(opt.id as ServiceType)}
                class="cursor-pointer rounded-full border px-4 py-2 text-xs font-medium transition-colors {serviceType === opt.id
                  ? 'border-[var(--color-gold)] bg-[var(--color-gold)] text-[#14100E]'
                  : 'border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}"
              >
                {opt.label}
              </button>
            {/each}
          </div>

          <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="flex flex-col gap-2">
              <label for="co-name" class="text-xs font-medium text-[var(--color-ink-muted)]">
                Nama pemesan
              </label>
              <input
                id="co-name"
                type="text"
                bind:value={customerName}
                oninput={() => { fieldErrors.name = undefined; }}
                aria-invalid={Boolean(fieldErrors.name)}
                placeholder="Budi Santoso"
                class="input-field {fieldErrors.name ? 'is-error' : ''}"
              />
              {#if fieldErrors.name}
                <p class="text-xs font-medium text-[var(--color-error-text)]">{fieldErrors.name}</p>
              {/if}
            </div>

            <div class="flex flex-col gap-2">
              <label for="co-wa" class="text-xs font-medium text-[var(--color-ink-muted)]">
                Nomor WhatsApp {serviceType === 'delivery' ? '(wajib)' : '(opsional)'}
              </label>
              <input
                id="co-wa"
                type="tel"
                bind:value={customerWa}
                oninput={() => { fieldErrors.wa = undefined; }}
                aria-invalid={Boolean(fieldErrors.wa)}
                placeholder="0812-3456-7890"
                class="input-field {fieldErrors.wa ? 'is-error' : ''}"
              />
              {#if fieldErrors.wa}
                <p class="text-xs font-medium text-[var(--color-error-text)]">{fieldErrors.wa}</p>
              {/if}
            </div>
          </div>

          {#if serviceType === 'dine_in'}
            <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[144px_1fr]">
              <div class="flex flex-col gap-2">
                <label for="co-table" class="text-xs font-medium text-[var(--color-ink-muted)]">
                  Nomor meja
                </label>
                <input
                  id="co-table"
                  type="number"
                  min="1"
                  max="99"
                  bind:value={tableNumber}
                  oninput={() => { fieldErrors.table = undefined; }}
                  aria-invalid={Boolean(fieldErrors.table)}
                  class="input-field tabular font-semibold {fieldErrors.table ? 'is-error' : ''}"
                />
                {#if fieldErrors.table}
                  <p class="text-xs font-medium text-[var(--color-error-text)]">{fieldErrors.table}</p>
                {/if}
              </div>
              <div class="flex flex-col gap-2">
                <label for="co-loc" class="text-xs font-medium text-[var(--color-ink-muted)]">
                  Keterangan area (opsional)
                </label>
                <input
                  id="co-loc"
                  type="text"
                  bind:value={locationNote}
                  placeholder="Area Utama dekat jendela"
                  class="input-field"
                />
              </div>
            </div>
          {:else if serviceType === 'delivery'}
            <div class="mt-4 flex flex-col gap-2">
              <label for="co-addr" class="text-xs font-medium text-[var(--color-ink-muted)]">
                Alamat lengkap pengiriman
              </label>
              <input
                id="co-addr"
                type="text"
                bind:value={locationNote}
                oninput={() => { fieldErrors.addr = undefined; }}
                aria-invalid={Boolean(fieldErrors.addr)}
                placeholder="Jl. Merdeka No. 10, RT 02/03"
                class="input-field {fieldErrors.addr ? 'is-error' : ''}"
              />
              {#if fieldErrors.addr}
                <p class="text-xs font-medium text-[var(--color-error-text)]">{fieldErrors.addr}</p>
              {/if}
            </div>
          {/if}
        </div>

        <div in:fly={{ y: 16, duration: 260, delay: 40 }} class="surface-card p-6">
          <h2 class="font-display text-xl font-semibold text-[var(--color-ink)]">
            2. Metode Pembayaran
          </h2>

          <div class="mt-4 flex flex-col gap-3">
            {#each [
              { id: 'qris', badge: 'Rekomendasi', desc: 'Scan QRIS lalu admin mengonfirmasi pembayaran Anda' },
              { id: 'ewallet', badge: 'Instan', desc: 'Transfer dari dompet digital ke nomor Omah Pawon' },
              { id: 'va', badge: 'Bank', desc: 'Transfer melalui mobile banking ke rekening Omah Pawon' },
            ] as opt}
              {@const selected = paymentMethod === opt.id}
              <button
                type="button"
                onclick={() => (paymentMethod = opt.id as PaymentMethod)}
                class="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-colors {selected
                  ? 'border-[var(--color-gold)] bg-[var(--color-gold-soft)]'
                  : 'border-[var(--color-line)] bg-[var(--color-bg-deep)] hover:border-[var(--color-line-strong)]'}"
              >
                <div>
                  <p class="text-sm font-semibold text-[var(--color-ink)]">
                    {PAYMENT_LABELS[opt.id as PaymentMethod]}
                  </p>
                  <p class="mt-0.5 text-xs text-[var(--color-ink-muted)]">{opt.desc}</p>
                </div>
                <span
                  class="shrink-0 rounded-full px-3 py-1 text-[11px] font-medium {selected
                    ? 'bg-[var(--color-gold)] text-[#14100E]'
                    : 'border border-[var(--color-line)] text-[var(--color-ink-muted)]'}"
                >
                  {opt.badge}
                </span>
              </button>
            {/each}
          </div>

          <div class="mt-5 rounded-2xl border border-[var(--color-line-strong)] bg-[var(--color-bg-deep)] p-4">
            <p class="text-xs font-medium text-[var(--color-gold)]">Instruksi pembayaran</p>
            {#if paymentMethod === 'qris'}
              <div class="mt-3 flex flex-wrap items-center gap-4">
                {#if merchant.qris_image_url}
                  <img
                    src={merchant.qris_image_url}
                    alt="Kode QRIS Omah Pawon"
                    class="h-28 w-28 rounded-xl bg-white object-contain p-1"
                  />
                {:else}
                  <div class="flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-xl bg-[#FAF5EB] p-2 text-[#14100E]">
                    <svg viewBox="0 0 80 80" class="h-20 w-20" aria-label="Ilustrasi QRIS">
                      <rect x="4" y="4" width="24" height="24" fill="none" stroke="currentColor" stroke-width="4" />
                      <rect x="11" y="11" width="10" height="10" fill="currentColor" />
                      <rect x="52" y="4" width="24" height="24" fill="none" stroke="currentColor" stroke-width="4" />
                      <rect x="59" y="11" width="10" height="10" fill="currentColor" />
                      <rect x="4" y="52" width="24" height="24" fill="none" stroke="currentColor" stroke-width="4" />
                      <rect x="11" y="59" width="10" height="10" fill="currentColor" />
                      <rect x="36" y="8" width="6" height="6" fill="currentColor" />
                      <rect x="36" y="20" width="6" height="14" fill="currentColor" />
                      <rect x="8" y="36" width="14" height="6" fill="currentColor" />
                      <rect x="30" y="40" width="12" height="12" fill="currentColor" />
                      <rect x="48" y="36" width="10" height="6" fill="currentColor" />
                      <rect x="64" y="36" width="12" height="10" fill="currentColor" />
                      <rect x="42" y="58" width="8" height="16" fill="currentColor" />
                      <rect x="58" y="54" width="16" height="8" fill="currentColor" />
                      <rect x="62" y="68" width="12" height="8" fill="currentColor" />
                    </svg>
                    <span class="font-mono text-[9px] font-semibold">QRIS SIMULASI</span>
                  </div>
                {/if}
                <div class="text-sm text-[var(--color-ink-muted)]">
                  <p class="font-semibold text-[var(--color-ink)]">Omah Pawon Official</p>
                  <p class="mt-1 text-xs leading-relaxed">
                    Scan kode QRIS ini dan bayar tepat
                    <strong class="tabular text-[var(--color-gold-light)]">{formatRupiah(quote?.total_amount ?? 0)}</strong>.
                    Setelah itu tekan tombol <strong>Saya Sudah Bayar</strong>.
                  </p>
                </div>
              </div>
            {:else if paymentMethod === 'ewallet'}
              <p class="mt-2 font-mono text-sm font-semibold text-[var(--color-ink)]">{merchant.ewallet_info}</p>
              <p class="mt-1 text-xs text-[var(--color-ink-muted)]">
                Transfer tepat <strong class="tabular text-[var(--color-gold-light)]">{formatRupiah(quote?.total_amount ?? 0)}</strong> lalu tekan <strong>Saya Sudah Bayar</strong>.
              </p>
            {:else}
              <p class="mt-2 font-mono text-sm font-semibold text-[var(--color-ink)]">{merchant.bank_info}</p>
              <p class="mt-1 text-xs text-[var(--color-ink-muted)]">
                Transfer tepat <strong class="tabular text-[var(--color-gold-light)]">{formatRupiah(quote?.total_amount ?? 0)}</strong> lalu tekan <strong>Saya Sudah Bayar</strong>.
              </p>
            {/if}
          </div>
        </div>
      </div>

      <aside class="surface-card h-fit p-6 lg:sticky lg:top-[96px]">
        <h2 class="font-display text-2xl font-semibold text-[var(--color-ink)]">
          Ringkasan Pembayaran
        </h2>

        <div class="mt-4 space-y-2 border-b border-[var(--color-line)] pb-4 text-sm">
          {#each store.items as item (item.key)}
            {@const lineTotal = (item.unitPrice + item.addons.reduce((s, a) => s + a.price, 0)) * item.qty}
            <div class="flex justify-between gap-2 text-[var(--color-ink-muted)]">
              <span class="truncate">{item.qty}× {item.name}</span>
              <span class="tabular shrink-0 font-medium text-[var(--color-ink)]">{formatRupiah(lineTotal)}</span>
            </div>
          {/each}
        </div>

        <div class="mt-4 space-y-2 border-b border-[var(--color-line)] pb-4 text-sm">
          <div class="flex justify-between text-[var(--color-ink-muted)]">
            <span>Subtotal</span>
            <span class="tabular font-medium text-[var(--color-ink)]">{formatRupiah(quote?.subtotal ?? 0)}</span>
          </div>
          <div class="flex justify-between text-[var(--color-ink-muted)]">
            <span>Pajak restoran (10%)</span>
            <span class="tabular font-medium text-[var(--color-ink)]">{formatRupiah(quote?.tax_amount ?? 0)}</span>
          </div>
          <div class="flex justify-between text-[var(--color-ink-muted)]">
            <span>Biaya layanan</span>
            <span class="tabular font-medium {quote?.service_fee ? 'text-[var(--color-ink)]' : 'text-[#7DE0A6]'}">
              {quote?.service_fee ? formatRupiah(quote.service_fee) : 'Gratis'}
            </span>
          </div>
          {#if quote?.discount_amount}
            <div class="flex justify-between text-[#7DE0A6]">
              <span>Diskon ({quote.promo_code})</span>
              <span class="tabular font-medium">− {formatRupiah(quote.discount_amount)}</span>
            </div>
          {/if}
        </div>

        <div class="mt-4 flex items-center justify-between">
          <span class="text-base font-medium text-[var(--color-ink)]">Total</span>
          <span class="tabular font-display text-2xl font-semibold text-[var(--color-gold-light)]">
            {formatRupiah(quote?.total_amount ?? 0)}
          </span>
        </div>

        {#if errorMsg}
          <div class="mt-4 rounded-xl border border-[var(--color-error)]/40 bg-[var(--color-error-soft)] px-4 py-3 text-xs font-medium text-[var(--color-error-text)]">
            {errorMsg}
          </div>
        {/if}

        <button
          type="button"
          disabled={submitting || !quote}
          onclick={handleConfirmPaid}
          class="btn-primary mt-5 w-full !py-3"
        >
          <span class="tabular">
            {submitting
              ? 'Mengirim pesanan...'
              : `Saya Sudah Bayar · ${formatRupiah(quote?.total_amount ?? 0)}`}
          </span>
        </button>

        <p class="mt-3 text-center text-[11px] text-[var(--color-ink-muted)]">
          Struk termal dicetak otomatis setelah pesanan terkirim.
        </p>
      </aside>
    </div>
  {/if}
</section>
