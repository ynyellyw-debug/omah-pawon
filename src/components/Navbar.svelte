<script lang="ts">
  import Icon from './Icon.svelte';
  import { store } from '../lib/cart.svelte';

  interface Props {
    currentPath: string;
    snowEnabled: boolean;
    onToggleSnow: () => void;
    onNavigate: (path: string) => void;
    onOpenTableDrawer: () => void;
    onJumpSection: (sectionId: string) => void;
  }

  let {
    currentPath,
    snowEnabled,
    onToggleSnow,
    onNavigate,
    onOpenTableDrawer,
    onJumpSection,
  }: Props = $props();

  let badgeLabel = $derived.by(() => {
    if (!store.session.configured) return 'Pilih Meja';
    if (store.session.serviceType === 'dine_in') return `Meja ${store.session.tableNumber ?? 5}`;
    if (store.session.serviceType === 'delivery') return 'Pesan Antar';
    return 'Ambil Sendiri';
  });

  let mobileBadgeLabel = $derived.by(() => {
    if (!store.session.configured) return 'Meja';
    if (store.session.serviceType === 'dine_in') return `Meja ${store.session.tableNumber ?? 5}`;
    if (store.session.serviceType === 'delivery') return 'Antar';
    return 'Ambil';
  });

  function goSection(id: string) {
    if (currentPath !== '/') {
      onNavigate('/');
      setTimeout(() => onJumpSection(id), 320);
      return;
    }
    onJumpSection(id);
  }
</script>

<header
  class="no-print sticky top-0 z-40 h-[68px] border-b border-[var(--color-line)] bg-[#14100E] sm:h-[76px]"
>
  <div class="mx-auto flex h-full max-w-[1320px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
    <button
      type="button"
      onclick={() => goSection('top')}
      class="group flex min-w-0 shrink-0 cursor-pointer items-center gap-2 text-left sm:gap-3"
    >
      <img
        src="/images/omah-pawon-logo.png"
        alt="Logo Omah Pawon"
        class="h-9 w-9 shrink-0 object-contain transition-transform duration-300 group-hover:scale-105 sm:h-12 sm:w-12"
      />
      <span class="block leading-none">
        <span class="font-brand block whitespace-nowrap text-[14px] font-semibold leading-none tracking-[0.04em] text-[var(--color-gold-light)] sm:text-[19px] sm:tracking-[0.06em]">
          Omah Pawon
        </span>
        <span class="font-tagline mt-0.5 block whitespace-nowrap text-[11px] font-medium italic leading-tight tracking-[0.02em] text-[var(--color-ink-muted)] sm:text-[13px]">
          Cita Rasa Nusantara
        </span>
      </span>
    </button>

    {#if !currentPath.startsWith('/admin')}
      <nav class="hidden items-center gap-7 lg:flex" aria-label="Navigasi Utama">
        <button
          type="button"
          onclick={() => goSection('top')}
          class="cursor-pointer whitespace-nowrap py-2 text-sm font-medium transition-colors hover:text-[var(--color-gold-light)] {currentPath === '/'
            ? 'text-[var(--color-ink)]'
            : 'text-[var(--color-ink-muted)]'}"
        >
          Beranda
        </button>
        <button
          type="button"
          onclick={() => goSection('rekomendasi')}
          class="cursor-pointer whitespace-nowrap py-2 text-sm font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-gold-light)]"
        >
          Rekomendasi
        </button>
        <button
          type="button"
          onclick={() => goSection('katalog-menu')}
          class="cursor-pointer whitespace-nowrap py-2 text-sm font-medium text-[var(--color-gold-light)] transition-colors hover:text-[var(--color-ink)]"
        >
          Katalog Menu
        </button>
      </nav>
    {/if}

    <div class="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
      <button
        type="button"
        onclick={onToggleSnow}
        title={snowEnabled ? 'Matikan efek salju' : 'Nyalakan efek salju'}
        aria-label={snowEnabled ? 'Matikan efek salju' : 'Nyalakan efek salju'}
        class="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors sm:flex {snowEnabled
          ? 'border-[var(--color-line-strong)] bg-[var(--color-gold-soft)] text-[var(--color-gold-light)]'
          : 'border-[var(--color-line)] bg-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}"
      >
        <Icon name="snow" class="h-4 w-4" />
      </button>

      {#if !currentPath.startsWith('/admin')}
        <button
          type="button"
          onclick={onOpenTableDrawer}
          class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-[var(--color-line-strong)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-gold)] hover:text-[var(--color-gold-light)] sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm"
        >
          <Icon name="table" class="h-3.5 w-3.5 text-[var(--color-gold)]" />
          <span class="sm:hidden">{mobileBadgeLabel}</span>
          <span class="hidden sm:inline">{badgeLabel}</span>
        </button>

        <button
          id="nav-cart-cta"
          type="button"
          onclick={() => onNavigate('/keranjang')}
          class="btn-primary !gap-1.5 !px-2.5 !py-1.5 sm:!gap-2 sm:!px-4 sm:!py-2"
        >
          <Icon name="cart" class="h-4 w-4" />
          <span class="hidden sm:inline">Keranjang</span>
          {#key store.badgePulse}
            <span
              class="animate-pop tabular inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-gold)] px-1 text-[11px] font-bold text-[#14100E] sm:px-1.5"
            >
              {store.totalQty}
            </span>
          {/key}
        </button>
      {:else}
        <button
          type="button"
          onclick={() => onNavigate('/')}
          class="btn-secondary !px-4 !py-2 !text-xs"
        >
          <Icon name="arrow-left" class="h-3.5 w-3.5" />
          Halaman Pelanggan
        </button>
      {/if}
    </div>
  </div>
</header>
