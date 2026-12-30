<script lang="ts">
  import { flip } from 'svelte/animate';
  import { fly } from 'svelte/transition';
  import DishVisual from '../components/DishVisual.svelte';
  import Icon from '../components/Icon.svelte';
  import { fetchMenu, fetchQuote } from '../lib/api';
  import { store } from '../lib/cart.svelte';
  import { flyToCart } from '../lib/fly';
  import { formatRupiah } from '../lib/format';
  import { SERVICE_LABELS, type MenuItem, type QuoteResponse } from '../lib/types';

  interface Props {
    onNavigate: (path: string) => void;
  }

  let { onNavigate }: Props = $props();

  let promoInput = $state(store.promoCode || '');
  let quote = $state<QuoteResponse | null>(null);
  let quoteLoading = $state(false);
  let upsells = $state<MenuItem[]>([]);

  $effect(() => {
    void fetchMenu('minuman')
      .then((res) => {
        upsells = res.items.filter((m) => m.is_upsell).slice(0, 3);
      })
      .catch(() => {});
  });

  $effect(() => {
    const itemsSnapshot = store.items.map((i) => ({ ...i, addons: [...i.addons] }));
    const service = store.session.serviceType;
    const promo = store.promoCode;
    if (itemsSnapshot.length === 0) {
      quote = null;
      return;
    }
    quoteLoading = true;
    void fetchQuote(itemsSnapshot, service, promo)
      .then((res) => {
        quote = res;
      })
      .catch((err) => {
        store.showToast(err instanceof Error ? err.message : 'Gagal menghitung harga.', 'error');
      })
      .finally(() => {
        quoteLoading = false;
      });
  });

  function applyPromo() {
    store.setPromoCode(promoInput.trim().toUpperCase());
  }

  let serviceLineLabel = $derived(
    store.session.serviceType === 'dine_in'
      ? `Layanan Meja ${store.session.tableNumber ?? 5}`
      : SERVICE_LABELS[store.session.serviceType]
  );
</script>

<section class="relative z-20 mx-auto max-w-[1320px] px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
  <div class="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-7 sm:gap-4">
    <div>
      <h1 class="font-display text-2xl font-semibold text-[var(--color-ink)] sm:text-4xl">
        Keranjang Pesanan
      </h1>
      <p class="mt-1 text-sm text-[var(--color-ink-muted)]">
        Periksa hidangan Anda atau gunakan kode <strong class="text-[var(--color-gold-light)]">MERDEKA17</strong>.
      </p>
    </div>

    <button type="button" onclick={() => onNavigate('/')} class="btn-secondary">
      <Icon name="plus" class="h-4 w-4" />
      Tambah Menu
    </button>
  </div>

  {#if store.items.length === 0}
    <div in:fly={{ y: 16, duration: 240 }} class="surface-card mx-auto max-w-lg p-10 text-center">
      <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[var(--color-line-strong)] bg-[var(--color-gold-soft)] text-[var(--color-gold-light)]">
        <Icon name="cart" class="h-6 w-6" />
      </div>
      <h2 class="mt-4 font-display text-2xl font-semibold text-[var(--color-ink)]">
        Keranjang masih kosong
      </h2>
      <p class="mt-1.5 text-sm text-[var(--color-ink-muted)]">
        Pilih hidangan Nusantara favorit Anda dari menu utama.
      </p>
      <button type="button" onclick={() => onNavigate('/')} class="btn-primary mt-6">
        Jelajahi Menu
      </button>
    </div>
  {:else}
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_0.95fr]">
      <div class="flex flex-col gap-6">
        <div class="surface-card divide-y divide-[var(--color-line)] p-4 sm:p-6">
          {#each store.items as item (item.key)}
            {@const addonSum = item.addons.reduce((s, a) => s + a.price, 0)}
            {@const unitTotal = item.unitPrice + addonSum}
            <div
              animate:flip={{ duration: 260 }}
              in:fly={{ y: 12, duration: 200 }}
              class="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4"
            >
              <div class="flex items-start gap-3 sm:min-w-0 sm:flex-1 sm:items-center sm:gap-4">
                <div class="h-[72px] w-[88px] shrink-0 overflow-hidden rounded-xl border border-[var(--color-line)] sm:h-[72px] sm:w-[96px]">
                  <DishVisual slug={item.slug} category={item.category} name={item.name} />
                </div>

                <div class="min-w-0 flex-1">
                  <h3 class="font-display text-base font-semibold leading-snug text-[var(--color-ink)] sm:text-lg">
                    {item.name}
                  </h3>
                  <p class="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                    {[item.spiceOrTemp, ...item.addons.map((a) => `+ ${a.name}`)].join(', ')}
                  </p>
                  {#if item.note}
                    <p class="mt-0.5 text-xs italic text-[var(--color-gold-light)]">"{item.note}"</p>
                  {/if}
                  <p class="tabular mt-1.5 hidden text-sm font-semibold text-[var(--color-gold-light)] sm:block">
                    {formatRupiah(unitTotal * item.qty)}
                  </p>
                </div>
              </div>

              <div class="flex items-center justify-between gap-3 sm:justify-end">
                <p class="tabular text-sm font-semibold text-[var(--color-gold-light)] sm:hidden">
                  {formatRupiah(unitTotal * item.qty)}
                </p>

                <div class="flex shrink-0 items-center rounded-full border border-[var(--color-line)] bg-[var(--color-bg-deep)]">
                  <button
                    type="button"
                    onclick={() => store.updateQty(item.key, item.qty - 1)}
                    class="flex h-9 w-9 cursor-pointer items-center justify-center text-[var(--color-ink)] hover:text-[var(--color-gold)]"
                    aria-label="Kurangi jumlah"
                  >
                    <Icon name="minus" class="h-3.5 w-3.5" />
                  </button>
                  <span class="tabular w-7 text-center text-sm font-semibold">{item.qty}</span>
                  <button
                    type="button"
                    onclick={() => store.updateQty(item.key, item.qty + 1)}
                    class="flex h-9 w-9 cursor-pointer items-center justify-center text-[var(--color-ink)] hover:text-[var(--color-gold)]"
                    aria-label="Tambah jumlah"
                  >
                    <Icon name="plus" class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          {/each}
        </div>

        {#if upsells.length > 0}
          <div class="surface-card p-5 sm:p-6">
            <h2 class="font-display text-xl font-semibold text-[var(--color-ink)]">
              Minuman Pendamping
            </h2>
            <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {#each upsells as drink (drink.slug)}
                <div class="group flex items-center gap-3 overflow-hidden rounded-2xl border border-[var(--color-line)] bg-[var(--color-bg-deep)] p-3 transition-colors hover:border-[var(--color-line-strong)] sm:block sm:p-0">
                  <div class="h-16 w-20 shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-full sm:rounded-none">
                    <DishVisual slug={drink.slug} category={drink.category} name={drink.name} />
                  </div>
                  <div class="min-w-0 flex-1 sm:p-3">
                    <p class="truncate text-sm font-medium text-[var(--color-ink)]">{drink.name}</p>
                    <div class="mt-1.5 flex items-center justify-between gap-2 sm:mt-2">
                      <span class="tabular text-xs font-semibold text-[var(--color-gold-light)]">
                        {formatRupiah(drink.price)}
                      </span>
                      <button
                        type="button"
                        onclick={(e) => {
                          flyToCart(e.currentTarget as HTMLElement);
                          store.addItem(drink);
                        }}
                        class="shrink-0 cursor-pointer rounded-full border border-[var(--color-line-strong)] px-3 py-1 text-[11px] font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-gold)] hover:text-[#14100E]"
                      >
                        + Tambah
                      </button>
                    </div>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>

      <aside class="surface-card h-fit p-6 lg:sticky lg:top-[96px]">
        <h2 class="font-display text-2xl font-semibold text-[var(--color-ink)]">Ringkasan</h2>

        <form onsubmit={(e) => { e.preventDefault(); applyPromo(); }} class="mt-5">
          <label for="promo-input" class="text-xs font-medium text-[var(--color-ink-muted)]">
            Kode promo
          </label>
          <div class="mt-1.5 flex gap-2">
            <input
              id="promo-input"
              type="text"
              bind:value={promoInput}
              placeholder="MERDEKA17"
              class="input-field font-mono uppercase {quote?.promo_message && !quote?.promo_valid ? 'is-error' : ''}"
            />
            <button type="submit" class="btn-secondary shrink-0 !px-4">
              Pakai
            </button>
          </div>
          {#if quote?.promo_message}
            <p
              class="mt-2 text-xs font-medium {quote.promo_valid
                ? 'text-[#7DE0A6]'
                : 'text-[var(--color-error-text)]'}"
            >
              {quote.promo_message}
            </p>
          {/if}
        </form>

        <div class="mt-5 space-y-2.5 border-y border-[var(--color-line)] py-4 text-sm">
          <div class="flex justify-between text-[var(--color-ink-muted)]">
            <span>Subtotal ({store.totalQty} item)</span>
            <span class="tabular font-medium text-[var(--color-ink)]">
              {formatRupiah(quote?.subtotal ?? store.estimatedSubtotal)}
            </span>
          </div>
          <div class="flex justify-between text-[var(--color-ink-muted)]">
            <span>Pajak restoran (10%)</span>
            <span class="tabular font-medium text-[var(--color-ink)]">
              {formatRupiah(quote?.tax_amount ?? Math.round(store.estimatedSubtotal * 0.1))}
            </span>
          </div>
          <div class="flex justify-between text-[var(--color-ink-muted)]">
            <span>{serviceLineLabel}</span>
            <span class="tabular font-medium {store.session.serviceType === 'delivery' ? 'text-[var(--color-ink)]' : 'text-[#7DE0A6]'}">
              {quote?.service_fee ? formatRupiah(quote.service_fee) : store.session.serviceType === 'delivery' ? 'Rp 10.000' : 'Gratis'}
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
          <span class="text-base font-medium text-[var(--color-ink)]">Total bayar</span>
          <span class="tabular font-display text-2xl font-semibold text-[var(--color-gold-light)]">
            {quoteLoading ? '...' : formatRupiah(quote?.total_amount ?? 0)}
          </span>
        </div>

        <button
          type="button"
          onclick={() => onNavigate('/pembayaran')}
          class="btn-primary mt-6 w-full !py-3.5"
        >
          Lanjut ke Pembayaran
          <Icon name="arrow-right" class="h-4 w-4" />
        </button>
      </aside>
    </div>
  {/if}
</section>
