<script lang="ts">
  import { fade } from 'svelte/transition';
  import AmbientSnow from './components/AmbientSnow.svelte';
  import Navbar from './components/Navbar.svelte';
  import TableDrawer from './components/TableDrawer.svelte';
  import Toast from './components/Toast.svelte';
  import { store } from './lib/cart.svelte';
  import type { Category } from './lib/types';
  import Admin from './pages/Admin.svelte';
  import Cart from './pages/Cart.svelte';
  import Checkout from './pages/Checkout.svelte';
  import MenuDashboard from './pages/MenuDashboard.svelte';
  import OrderStatus from './pages/OrderStatus.svelte';
  import TableEntry from './pages/TableEntry.svelte';

  let currentPath = $state(typeof window !== 'undefined' ? window.location.pathname : '/');
  let activeCategory = $state<Category | 'all'>('all');
  let tableDrawerOpen = $state(false);
  let curtainRunning = $state(false);
  let snowEnabled = $state(true);

  $effect(() => {
    try {
      const saved = localStorage.getItem('omah_pawon_snow');
      if (saved === '0') snowEnabled = false;
    } catch {
      // ignore storage errors
    }
  });

  function toggleSnow() {
    snowEnabled = !snowEnabled;
    try {
      localStorage.setItem('omah_pawon_snow', snowEnabled ? '1' : '0');
    } catch {
      // ignore
    }
  }

  $effect(() => {
    const onPop = () => {
      currentPath = window.location.pathname || '/';
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  });

  function navigate(path: string) {
    if (path === currentPath) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      window.history.pushState({}, '', path);
      currentPath = path;
      window.scrollTo({ top: 0 });
      return;
    }

    curtainRunning = false;
    requestAnimationFrame(() => {
      curtainRunning = true;
      setTimeout(() => {
        window.history.pushState({}, '', path);
        currentPath = path;
        window.scrollTo({ top: 0, behavior: 'instant' });
      }, 150);
      setTimeout(() => {
        curtainRunning = false;
      }, 340);
    });
  }

  function jumpSection(sectionId: string) {
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  let orderMatch = $derived(currentPath.match(/^\/pesanan\/([^/]+)$/));
  let showTableEntry = $derived(
    currentPath === '/meja' || (currentPath === '/' && !store.session.configured)
  );
</script>

<div class="relative flex min-h-screen flex-col">
  <AmbientSnow enabled={snowEnabled} />
  <div class="curtain-wipe no-print {curtainRunning ? 'is-running' : ''}" aria-hidden="true"></div>

  <Navbar
    {currentPath}
    {snowEnabled}
    onToggleSnow={toggleSnow}
    onNavigate={navigate}
    onOpenTableDrawer={() => (tableDrawerOpen = true)}
    onJumpSection={jumpSection}
  />

  <main class="flex-1">
    {#key currentPath + (showTableEntry ? ':meja' : '')}
      <div in:fade={{ duration: 200 }}>
        {#if currentPath.startsWith('/admin')}
          <Admin />
        {:else if currentPath === '/keranjang'}
          <Cart onNavigate={navigate} />
        {:else if currentPath === '/pembayaran'}
          <Checkout onNavigate={navigate} />
        {:else if orderMatch}
          <OrderStatus orderCode={decodeURIComponent(orderMatch[1])} onNavigate={navigate} />
        {:else if showTableEntry}
          <TableEntry onDone={() => navigate('/')} />
        {:else}
          <MenuDashboard
            {activeCategory}
            onCategoryChange={(cat) => (activeCategory = cat)}
            onNavigate={navigate}
          />
        {/if}
      </div>
    {/key}
  </main>

  <footer class="no-print relative z-20 mt-14 border-t border-[var(--color-line)] bg-[var(--color-bg-deep)]/80 py-6">
    <div class="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 text-xs text-[var(--color-ink-muted)] sm:px-6 lg:px-8">
      <div class="flex items-center gap-3">
        <img
          src="/images/omah-pawon-logo.png"
          alt="Logo Omah Pawon"
          class="h-10 w-10 object-contain"
        />
        <div>
          <p class="font-brand text-sm font-semibold tracking-[0.06em] text-[var(--color-gold-light)]">
            Omah Pawon
          </p>
          <p class="font-tagline text-xs italic text-[var(--color-ink-muted)]">
            Cita Rasa Nusantara · <span class="font-javanese not-italic">ꦲꦺꦴꦩꦃ ꦥꦮꦺꦴꦤ꧀</span>
          </p>
        </div>
      </div>
      <div class="flex items-center gap-4">
        <button type="button" onclick={toggleSnow} class="cursor-pointer hover:text-[var(--color-gold-light)]">
          Efek Salju: {snowEnabled ? 'Aktif' : 'Nonaktif'}
        </button>
        <button type="button" onclick={() => (tableDrawerOpen = true)} class="cursor-pointer hover:text-[var(--color-gold-light)]">
          Ganti Meja
        </button>
        <button type="button" onclick={() => navigate('/admin')} class="cursor-pointer font-medium text-[var(--color-gold)] hover:text-[var(--color-gold-light)]">
          Panel Admin
        </button>
      </div>
    </div>
  </footer>

  <TableDrawer
    open={tableDrawerOpen}
    onClose={() => (tableDrawerOpen = false)}
    onConfirmed={() => {
      if (currentPath === '/meja') navigate('/');
    }}
  />

  <Toast />
</div>
