<script lang="ts">
  import { flip } from 'svelte/animate';
  import { fly } from 'svelte/transition';
  import CategoryPills from '../components/CategoryPills.svelte';
  import DetailModal from '../components/DetailModal.svelte';
  import Icon from '../components/Icon.svelte';
  import MenuCard from '../components/MenuCard.svelte';
  import RiffleDeck from '../components/RiffleDeck.svelte';
  import { fetchMenu } from '../lib/api';
  import { store } from '../lib/cart.svelte';
  import type { Addon, Category, MenuItem } from '../lib/types';

  interface Props {
    activeCategory: Category | 'all';
    onCategoryChange: (cat: Category | 'all') => void;
    onNavigate: (path: string) => void;
  }

  let { activeCategory, onCategoryChange, onNavigate }: Props = $props();

  let allItems = $state<MenuItem[]>([]);
  let addons = $state<Addon[]>([]);
  let counts = $state<Record<string, number>>({});
  let loading = $state(true);
  let errorMsg = $state('');
  let searchQuery = $state('');
  let selectedItem = $state<MenuItem | null>(null);

  $effect(() => {
    void loadCatalog();
  });

  async function loadCatalog() {
    loading = true;
    errorMsg = '';
    try {
      const data = await fetchMenu('all', '');
      allItems = data.items;
      addons = data.addons;
      counts = data.counts;
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : 'Gagal memuat menu.';
    } finally {
      loading = false;
    }
  }

  let signatureDeck = $derived(
    ['rendang-sapi-minang', 'sate-maranggi-purwakarta', 'rawon-surabaya', 'es-pisang-ijo-makassar']
      .map((slug) => allItems.find((m) => m.slug === slug))
      .filter((x): x is MenuItem => Boolean(x))
  );

  let railItems = $derived(
    ['rendang-sapi-minang', 'sate-maranggi-purwakarta', 'gulai-ayam-padang', 'es-pisang-ijo-makassar']
      .map((slug) => allItems.find((m) => m.slug === slug))
      .filter((x): x is MenuItem => Boolean(x))
  );

  let filteredItems = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      const catOk = activeCategory === 'all' || item.category === activeCategory;
      const qOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  });

  function scrollToCatalog() {
    document.getElementById('katalog-menu')?.scrollIntoView({ behavior: 'smooth' });
  }

  function handleModalAdd(payload: {
    item: MenuItem;
    qty: number;
    spiceOrTemp: string;
    addons: { slug: string; name: string; price: number }[];
    note: string;
    goToCart: boolean;
  }) {
    store.addItem(payload.item, {
      qty: payload.qty,
      spiceOrTemp: payload.spiceOrTemp,
      addons: payload.addons,
      note: payload.note,
    });
    selectedItem = null;
    if (payload.goToCart) onNavigate('/keranjang');
  }
</script>

<div class="relative z-20">
  <!-- Cinematic Hero + 3D Fanned Riffle Deck (Concept 01 + 10) -->
  <section id="top" class="scroll-mt-[84px] border-b border-[var(--color-line)] px-4 py-10 sm:px-6 lg:px-8">
    <div class="mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
      <div in:fly={{ y: 18, duration: 360 }}>
        <div class="flex flex-wrap items-center gap-3">
          <span class="font-javanese text-base leading-none text-[var(--color-gold-light)]">
            ꦲꦺꦴꦩꦃ ꦥꦮꦺꦴꦤ꧀
          </span>
          <span class="h-3.5 w-px bg-[var(--color-line-strong)]" aria-hidden="true"></span>
          <span class="font-tagline text-sm italic text-[var(--color-gold-light)]">
            Promo akhir tahun, kode MERDEKA17 untuk diskon 17%
          </span>
        </div>
        <h1 class="mt-2.5 font-brand text-4xl font-semibold leading-[1.08] tracking-[0.025em] text-[var(--color-ink)] sm:text-5xl lg:text-[54px]">
          Hidangan Nusantara<br />di Meja Anda
        </h1>
        <p class="mt-4 max-w-lg text-base leading-relaxed text-[var(--color-ink-muted)]">
          Arahkan kursor ke tumpukan kartu untuk mengipas sajian unggulan, atau cari menu langsung di bawah ini.
        </p>

        <form
          onsubmit={(e) => { e.preventDefault(); scrollToCatalog(); }}
          class="mt-6 flex max-w-lg items-center gap-2 rounded-full border border-[var(--color-line-strong)] bg-[var(--color-surface)] p-1.5"
        >
          <span class="pl-3 text-[var(--color-gold)]">
            <Icon name="search" class="h-4 w-4" />
          </span>
          <input
            type="search"
            bind:value={searchQuery}
            placeholder="Cari rendang, sate, rawon, pisang ijo"
            class="w-full bg-transparent px-2 py-2 text-sm text-[var(--color-ink)] outline-none placeholder:text-[var(--color-ink-dim)]"
          />
          <button type="submit" class="btn-gold shrink-0 !py-2">
            Cari Menu
          </button>
        </form>
      </div>

      <div in:fly={{ y: 24, duration: 420, delay: 80 }}>
        {#if signatureDeck.length > 0}
          <RiffleDeck
            items={signatureDeck}
            onOpenDetail={(dish) => (selectedItem = dish)}
            onQuickAdd={(dish) => store.addItem(dish)}
          />
        {:else if loading}
          <div class="mx-auto h-[380px] max-w-[300px] animate-pulse rounded-[22px] bg-[var(--color-surface)]"></div>
        {/if}
      </div>
    </div>
  </section>

  <!-- Clean 4-Card Featured Picks (no awkward cut-off 5th card) -->
  {#if railItems.length > 0}
    <section id="rekomendasi" class="mx-auto max-w-[1320px] scroll-mt-[88px] px-4 pt-12 sm:px-6 lg:px-8">
      <div class="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 class="font-display text-2xl font-semibold text-[var(--color-ink)] sm:text-3xl">
            Rekomendasi Koki
          </h2>
          <p class="mt-1 text-sm text-[var(--color-ink-muted)]">
            Empat sajian paling sering dipesan di Omah Pawon.
          </p>
        </div>
        <button
          type="button"
          onclick={scrollToCatalog}
          class="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[var(--color-gold-light)] transition-colors hover:text-[var(--color-ink)]"
        >
          Lihat semua 20 menu
          <Icon name="arrow-right" class="h-4 w-4" />
        </button>
      </div>

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {#each railItems as dish (dish.slug)}
          <MenuCard
            item={dish}
            onOpenDetail={(item) => (selectedItem = item)}
            onQuickAdd={(item) => store.addItem(item)}
          />
        {/each}
      </div>
    </section>
  {/if}

  <!-- Full Filterable Catalog — single source of truth for category filtering -->
  <section id="katalog-menu" class="mx-auto max-w-[1320px] scroll-mt-[88px] px-4 py-14 sm:px-6 lg:px-8">
    <div class="mb-7 flex flex-col gap-5 border-b border-[var(--color-line)] pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h2 class="font-display text-3xl font-semibold text-[var(--color-ink)] sm:text-4xl">
          Katalog Menu
        </h2>
        <p class="mt-1 text-sm text-[var(--color-ink-muted)]">
          Menampilkan <strong class="tabular text-[var(--color-ink)]">{filteredItems.length}</strong> menu
          {#if searchQuery.trim()}
            untuk "<span class="text-[var(--color-gold-light)]">{searchQuery.trim()}</span>"
            <button
              type="button"
              onclick={() => (searchQuery = '')}
              class="ml-1 cursor-pointer underline hover:text-[var(--color-gold-light)]"
            >
              Reset
            </button>
          {/if}
        </p>
      </div>

      <CategoryPills active={activeCategory} {counts} onSelect={onCategoryChange} />
    </div>

    {#if loading}
      <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {#each Array(8) as _}
          <div class="surface-card h-[330px] animate-pulse"></div>
        {/each}
      </div>
    {:else if errorMsg}
      <div class="surface-card mx-auto max-w-md p-8 text-center">
        <p class="font-medium text-[var(--color-accent)]">{errorMsg}</p>
        <button type="button" onclick={loadCatalog} class="btn-secondary mt-4">
          Muat Ulang
        </button>
      </div>
    {:else if filteredItems.length === 0}
      <div class="surface-card mx-auto max-w-md p-8 text-center">
        <p class="font-display text-xl font-semibold text-[var(--color-ink)]">Menu tidak ditemukan</p>
        <p class="mt-1 text-sm text-[var(--color-ink-muted)]">
          Tidak ada hasil untuk "{searchQuery}".
        </p>
        <button
          type="button"
          onclick={() => { searchQuery = ''; onCategoryChange('all'); }}
          class="btn-primary mt-5"
        >
          Tampilkan Semua
        </button>
      </div>
    {:else}
      <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {#each filteredItems as item (item.slug)}
          <div animate:flip={{ duration: 300 }} in:fly={{ y: 14, duration: 240 }}>
            <MenuCard
              {item}
              onOpenDetail={(dish) => (selectedItem = dish)}
              onQuickAdd={(dish) => store.addItem(dish)}
            />
          </div>
        {/each}
      </div>
    {/if}
  </section>

  {#if selectedItem}
    <DetailModal
      item={selectedItem}
      {addons}
      onClose={() => (selectedItem = null)}
      onAdd={handleModalAdd}
    />
  {/if}
</div>
