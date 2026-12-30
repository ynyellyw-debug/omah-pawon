<script lang="ts">
  import { fly } from 'svelte/transition';
  import Icon from '../components/Icon.svelte';
  import OrderTracker from '../components/OrderTracker.svelte';
  import { fetchOrder } from '../lib/api';
  import { formatClockOnly, formatRupiah, formatTimeId } from '../lib/format';
  import { PAYMENT_LABELS, SERVICE_LABELS, STATUS_LABELS, type OrderWithItems } from '../lib/types';

  interface Props {
    orderCode: string;
    onNavigate: (path: string) => void;
  }

  let { orderCode, onNavigate }: Props = $props();

  let data = $state<OrderWithItems | null>(null);
  let loading = $state(true);
  let errorMsg = $state('');
  let lastChecked = $state('');
  let printKey = $state(0);

  async function refresh() {
    try {
      const res = await fetchOrder(orderCode);
      data = res;
      errorMsg = '';
      lastChecked = formatClockOnly(new Date().toISOString());
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : 'Gagal memuat status pesanan.';
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    void orderCode;
    loading = true;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const startedAt = Date.now();

    const scheduleNext = () => {
      if (disposed) return;
      if (data && ['completed', 'rejected'].includes(data.order.status)) return;
      const ageMs = Date.now() - startedAt;
      // Backoff polling saves free-tier serverless + Supabase invocations
      const delay = ageMs > 180_000 ? 15000 : ageMs > 60_000 ? 8000 : 4000;
      timer = setTimeout(async () => {
        if (document.visibilityState === 'visible') {
          await refresh();
        }
        scheduleNext();
      }, delay);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !(data && ['completed', 'rejected'].includes(data.order.status))) {
        void refresh();
      }
    };

    void refresh().then(scheduleNext);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  });

  let tableLabel = $derived.by(() => {
    if (!data) return 'Meja';
    if (data.order.service_type === 'dine_in') return `Meja ${data.order.table_number}`;
    return SERVICE_LABELS[data.order.service_type];
  });
</script>

<section class="relative z-20 mx-auto max-w-[920px] px-4 py-10 sm:px-6">
  {#if loading}
    <div class="surface-card p-10 text-center text-sm text-[var(--color-ink-muted)]">
      Memuat status pesanan <strong class="font-mono text-[var(--color-ink)]">{orderCode}</strong>...
    </div>
  {:else if errorMsg || !data}
    <div class="surface-card p-8 text-center">
      <p class="font-medium text-[var(--color-accent)]">{errorMsg || 'Pesanan tidak ditemukan.'}</p>
      <button type="button" onclick={() => onNavigate('/')} class="btn-primary mt-4">
        Kembali ke Menu
      </button>
    </div>
  {:else}
    {@const order = data.order}
    <div in:fly={{ y: 18, duration: 300 }} class="flex flex-col gap-6">
      <div class="text-center">
        {#if order.status === 'awaiting_acc'}
          <span class="animate-gentle-pulse inline-flex items-center gap-2 rounded-full border border-[var(--color-line-strong)] bg-[var(--color-gold-soft)] px-4 py-2 text-xs font-medium text-[var(--color-gold-light)]">
            <Icon name="clock" class="h-3.5 w-3.5" />
            Menunggu konfirmasi pembayaran oleh admin
          </span>
          <h1 class="mt-3 font-display text-3xl font-semibold text-[var(--color-ink)] sm:text-4xl">
            Pesanan Diterima Sistem
          </h1>
          <p class="mt-2 text-sm text-[var(--color-ink-muted)]">
            Halaman ini diperbarui otomatis saat admin melakukan ACC.
          </p>
        {:else if order.status === 'rejected'}
          <span class="inline-flex items-center gap-2 rounded-full border border-[var(--color-error)]/40 bg-[var(--color-error-soft)] px-4 py-2 text-xs font-medium text-[var(--color-error-text)]">
            <Icon name="x" class="h-3.5 w-3.5" />
            Pesanan ditolak
          </span>
          <h1 class="mt-3 font-display text-3xl font-semibold text-[var(--color-ink)] sm:text-4xl">
            Pembayaran Belum Terverifikasi
          </h1>
          <p class="mt-2 text-sm text-[var(--color-error-text)]">
            {order.reject_reason || 'Pembayaran belum masuk.'}
          </p>
        {:else}
          <span class="inline-flex items-center gap-2 rounded-full border border-[var(--color-success)]/45 bg-[var(--color-success-soft)] px-4 py-2 text-xs font-medium text-[#A7E6C1]">
            <Icon name="check" class="h-3.5 w-3.5" />
            Pembayaran terverifikasi, {STATUS_LABELS[order.status]}
          </span>
          <h1 class="mt-3 font-display text-3xl font-semibold text-[var(--color-ink)] sm:text-4xl">
            {order.status === 'completed'
              ? 'Pesanan Selesai — Selamat Menikmati'
              : 'Pesanan Sedang Disiapkan Dapur'}
          </h1>
        {/if}

        <p class="tabular mt-2 font-mono text-xs text-[var(--color-ink-muted)]">
          #{order.order_code} · {tableLabel}
        </p>
      </div>

      {#if order.status !== 'awaiting_acc' && order.status !== 'rejected'}
        <OrderTracker status={order.status} {tableLabel} />
      {/if}

      <!-- Concept 10 Animated Thermal Receipt Printer -->
      <div class="mx-auto w-full max-w-[440px]">
        <div class="no-print printer-slot"></div>
        <div class="overflow-hidden px-3 pb-5 pt-0">
          {#key printKey}
            <div class="receipt-paper receipt-feed px-5 py-6 text-xs">
              <div class="text-center">
                <img
                  src="/images/omah-pawon-logo.png"
                  alt="Omah Pawon"
                  class="mx-auto mb-1 h-12 w-12 object-contain brightness-[0.38] saturate-[1.15]"
                />
                <p class="font-brand text-base font-semibold tracking-[0.08em] text-[#241914]">
                  Omah Pawon
                </p>
                <p class="font-javanese mt-0.5 text-[11px] text-[#6A5A4E]">
                  ꦲꦺꦴꦩꦃ ꦥꦮꦺꦴꦤ꧀
                </p>
                <p class="font-tagline mt-0.5 text-xs italic text-[#6A5A4E]">
                  Cita Rasa Nusantara · {tableLabel}
                </p>
                <p class="mt-0.5 text-[10px] text-[#7D6C5E]">
                  {formatTimeId(order.created_at)}
                </p>
              </div>

              <div class="my-4 space-y-1 border-y border-dashed border-[#241914]/30 py-3">
                <div class="flex justify-between gap-3">
                  <span class="text-[#6A5A4E]">Order</span>
                  <span class="font-semibold">#{order.order_code}</span>
                </div>
                <div class="flex justify-between gap-3">
                  <span class="text-[#6A5A4E]">Pemesan</span>
                  <span class="font-semibold">{order.customer_name}</span>
                </div>
                <div class="flex justify-between gap-3">
                  <span class="text-[#6A5A4E]">Metode</span>
                  <span class="text-right font-semibold">{PAYMENT_LABELS[order.payment_method]}</span>
                </div>
                <div class="flex justify-between gap-3">
                  <span class="text-[#6A5A4E]">Ref</span>
                  <span class="tabular">{order.payment_ref}</span>
                </div>
              </div>

              <div class="space-y-2.5">
                {#each data.items as item (item.id)}
                  <div class="flex justify-between gap-3">
                    <div>
                      <p class="font-semibold text-[#241914]">
                        {item.qty}× {item.item_name_snapshot}
                      </p>
                      <p class="text-[11px] text-[#6A5A4E]">
                        {[item.spice_or_temp, ...item.addons.map((a) => `+ ${a.name}`)].join(', ')}
                      </p>
                      {#if item.note}
                        <p class="text-[11px] italic text-[#8A3B2B]">"{item.note}"</p>
                      {/if}
                    </div>
                    <span class="tabular shrink-0 font-semibold">{formatRupiah(item.line_total)}</span>
                  </div>
                {/each}
              </div>

              <div class="mt-4 space-y-1 border-t border-dashed border-[#241914]/30 pt-3 text-[11px] text-[#6A5A4E]">
                <div class="flex justify-between">
                  <span>Subtotal</span>
                  <span class="tabular">{formatRupiah(order.subtotal)}</span>
                </div>
                <div class="flex justify-between">
                  <span>Pajak (10%)</span>
                  <span class="tabular">{formatRupiah(order.tax_amount)}</span>
                </div>
                <div class="flex justify-between">
                  <span>Layanan</span>
                  <span class="tabular">{order.service_fee ? formatRupiah(order.service_fee) : 'Gratis'}</span>
                </div>
                {#if order.discount_amount > 0}
                  <div class="flex justify-between text-[#1F6E43]">
                    <span>Promo {order.promo_code}</span>
                    <span class="tabular">− {formatRupiah(order.discount_amount)}</span>
                  </div>
                {/if}
              </div>

              <div class="mt-3 flex items-center justify-between border-t border-[#241914]/40 pt-3 text-sm font-bold text-[#241914]">
                <span>{order.paid_confirmed_at ? 'Total Lunas' : 'Total Tagihan'}</span>
                <span class="tabular text-base">{formatRupiah(order.total_amount)}</span>
              </div>
            </div>
          {/key}
        </div>
      </div>

      <div class="no-print flex flex-wrap justify-center gap-3">
        <button type="button" onclick={() => onNavigate('/')} class="btn-primary">
          Pesan Menu Lagi
        </button>
        <button type="button" onclick={() => window.print()} class="btn-secondary">
          <Icon name="printer" class="h-4 w-4" />
          Cetak Struk
        </button>
        <button type="button" onclick={() => (printKey += 1)} class="btn-secondary">
          Ulang Animasi Struk
        </button>
      </div>

      {#if lastChecked && order.status !== 'completed' && order.status !== 'rejected'}
        <p class="no-print text-center font-mono text-[11px] text-[var(--color-ink-dim)]">
          Cek otomatis terakhir {lastChecked}
        </p>
      {/if}
    </div>
  {/if}
</section>
