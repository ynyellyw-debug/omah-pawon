<script lang="ts">
  import { fly } from 'svelte/transition';
  import Icon from '../components/Icon.svelte';
  import RiffleDeck from '../components/RiffleDeck.svelte';
  import { fetchMenu } from '../lib/api';
  import { store } from '../lib/cart.svelte';
  import type { MenuItem, ServiceType } from '../lib/types';

  interface Props {
    onDone: () => void;
  }

  let { onDone }: Props = $props();

  const fallbackFeatured: MenuItem[] = [
    { id: 4, slug: 'rendang-sapi-minang', name: 'Rendang Daging Sapi Minang', region: 'Sumatera Barat', category: 'makan_siang', description: '', price: 32000, calories: 620, rating: 4.9, badge: 'Terlaris', is_upsell: false, is_available: true },
    { id: 10, slug: 'sate-maranggi-purwakarta', name: 'Sate Maranggi Purwakarta', region: 'Jawa Barat', category: 'makan_malam', description: '', price: 30000, calories: 540, rating: 4.9, badge: 'Terlaris', is_upsell: false, is_available: true },
    { id: 6, slug: 'rawon-surabaya', name: 'Rawon Daging Surabaya', region: 'Jawa Timur', category: 'makan_siang', description: '', price: 26000, calories: 490, rating: 4.9, badge: 'Kluwek Asli', is_upsell: false, is_available: true },
    { id: 16, slug: 'es-pisang-ijo-makassar', name: 'Es Pisang Ijo Makassar', region: 'Sulawesi Selatan', category: 'minuman', description: '', price: 16000, calories: 320, rating: 4.9, badge: 'Favorit', is_upsell: false, is_available: true },
  ];

  let serviceType = $state<ServiceType>(store.session.serviceType || 'dine_in');
  let tableInput = $state(String(store.session.tableNumber ?? 5));
  let errorMsg = $state('');
  let featured = $state<MenuItem[]>(fallbackFeatured);

  $effect(() => {
    void fetchMenu('all')
      .then((res) => {
        const picks = [
          'rendang-sapi-minang',
          'sate-maranggi-purwakarta',
          'rawon-surabaya',
          'es-pisang-ijo-makassar',
        ];
        featured = picks
          .map((slug) => res.items.find((i) => i.slug === slug))
          .filter((x): x is MenuItem => Boolean(x));
      })
      .catch(() => {});
  });

  function enter(override?: ServiceType) {
    const mode = override ?? serviceType;
    if (mode === 'dine_in') {
      const parsed = Number(tableInput);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 99) {
        errorMsg = 'Masukkan nomor meja yang valid (1–99).';
        return;
      }
      store.setService('dine_in', parsed);
      store.showToast(`Selamat datang di Meja ${parsed}`, 'success');
    } else {
      store.setService(mode, null);
      store.showToast(
        mode === 'delivery' ? 'Mode Pesan Antar aktif' : 'Mode Ambil Sendiri aktif',
        'success'
      );
    }
    onDone();
  }
</script>

<section class="relative z-20 mx-auto grid min-h-[calc(100vh-76px)] max-w-[1320px] grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
  <div in:fly={{ y: 20, duration: 420 }} class="flex flex-col gap-6">
    <div>
      <p class="font-javanese text-base leading-relaxed text-[var(--color-gold-light)]">
        ꦲꦺꦴꦩꦃ ꦥꦮꦺꦴꦤ꧀
      </p>
      <p class="font-tagline text-sm italic text-[var(--color-ink-muted)]">
        Omah Pawon, tanpa login
      </p>
      <h1 class="mt-2 font-brand text-4xl font-semibold leading-[1.08] tracking-[0.03em] text-[var(--color-ink)] sm:text-5xl">
        Cita Rasa Nusantara<br />di Meja Anda
      </h1>
      <p class="mt-4 max-w-lg text-base leading-relaxed text-[var(--color-ink-muted)]">
        Pilih nomor meja atau mode pesan antar, jelajahi 20 hidangan khas Nusantara,
        dan pantau pesanan Anda langsung dari dapur.
      </p>
    </div>

    <div class="surface-card max-w-md p-5 sm:p-6">
      <div class="grid grid-cols-3 gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-bg-deep)] p-1">
        {#each [
          { id: 'dine_in', label: 'Meja' },
          { id: 'delivery', label: 'Antar' },
          { id: 'pickup', label: 'Ambil' },
        ] as mode}
          <button
            type="button"
            onclick={() => { serviceType = mode.id as ServiceType; errorMsg = ''; }}
            class="cursor-pointer rounded-full py-2 text-xs font-semibold transition-colors {serviceType === mode.id
              ? 'bg-[var(--color-gold)] text-[#14100E]'
              : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}"
          >
            {mode.label}
          </button>
        {/each}
      </div>

      {#if serviceType === 'dine_in'}
        <div class="mt-5">
          <div class="flex items-center justify-between">
            <label for="entry-table" class="text-xs font-medium text-[var(--color-ink-muted)]">
              Nomor meja (1–99)
            </label>
            <div class="flex gap-1.5">
              {#each [1, 2, 5, 8] as n}
                <button
                  type="button"
                  onclick={() => { tableInput = String(n); errorMsg = ''; }}
                  class="tabular h-7 w-7 cursor-pointer rounded-full border text-xs font-semibold transition-colors {Number(tableInput) === n
                    ? 'border-[var(--color-gold)] bg-[var(--color-gold-soft)] text-[var(--color-gold-light)]'
                    : 'border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}"
                >
                  {n}
                </button>
              {/each}
            </div>
          </div>
          <input
            id="entry-table"
            type="number"
            min="1"
            max="99"
            inputmode="numeric"
            bind:value={tableInput}
            oninput={() => (errorMsg = '')}
            placeholder="5"
            class="input-field tabular mt-2.5 text-center text-2xl font-semibold {errorMsg ? 'is-error' : ''}"
          />
          {#if errorMsg}
            <p class="mt-1.5 text-xs text-[var(--color-accent)]">{errorMsg}</p>
          {/if}
        </div>
      {:else if serviceType === 'delivery'}
        <p class="mt-5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
          Biaya antar flat <strong class="tabular text-[var(--color-ink)]">Rp 10.000</strong>.
          Alamat dan nomor WhatsApp diisi di halaman checkout.
        </p>
      {:else}
        <p class="mt-5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
          Bebas biaya layanan. Ambil pesanan hangat langsung di kasir Omah Pawon.
        </p>
      {/if}

      <button type="button" onclick={() => enter()} class="btn-primary mt-5 w-full !py-3.5 text-sm">
        <span>
          {serviceType === 'dine_in'
            ? `Mulai Memesan (Meja ${tableInput || '?'})`
            : 'Lihat Menu'}
        </span>
        <Icon name="arrow-right" class="h-4 w-4" />
      </button>
    </div>
  </div>

  <div in:fly={{ y: 26, duration: 480, delay: 90 }}>
    {#if featured.length > 0}
      <RiffleDeck
        items={featured}
        onOpenDetail={() => enter()}
        onQuickAdd={(dish) => {
          store.addItem(dish);
          enter();
        }}
      />
    {:else}
      <div class="mx-auto h-[380px] max-w-[300px] animate-pulse rounded-[22px] bg-[var(--color-surface)]"></div>
    {/if}
  </div>
</section>
