<script lang="ts">
  import { flip } from 'svelte/animate';
  import { fly } from 'svelte/transition';
  import Icon from '../components/Icon.svelte';
  import {
    adminLogin,
    adminLogout,
    adminMe,
    fetchAdminOrders,
    sendAdminAction,
  } from '../lib/api';
  import { store } from '../lib/cart.svelte';
  import { formatClockOnly, formatRupiah, formatTimeId } from '../lib/format';
  import {
    PAYMENT_LABELS,
    SERVICE_LABELS,
    STATUS_LABELS,
    type AdminOrdersResponse,
  } from '../lib/types';

  let authenticated = $state(false);
  let checkingAuth = $state(true);
  let pinInput = $state('');
  let loginError = $state('');
  let loggingIn = $state(false);

  let activeTab = $state<'awaiting_acc' | 'processing' | 'completed' | 'rejected'>('awaiting_acc');
  let data = $state<AdminOrdersResponse | null>(null);
  let lastSynced = $state('');
  let busyOrderCode = $state('');
  let rejectTarget = $state<string | null>(null);
  let rejectReason = $state('');
  let soundEnabled = $state(true);
  let prevAwaitingCount = -1;

  function playChime() {
    if (!soundEnabled) return;
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.11);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    } catch {
      // autoplay blocked before user gesture
    }
  }

  $effect(() => {
    void adminMe()
      .then(() => {
        authenticated = true;
      })
      .catch(() => {
        authenticated = false;
      })
      .finally(() => {
        checkingAuth = false;
      });
  });

  async function refreshOrders() {
    if (!authenticated) return;
    try {
      const res = await fetchAdminOrders(activeTab);
      if (prevAwaitingCount >= 0 && res.counts.awaiting_acc > prevAwaitingCount) {
        playChime();
        store.showToast('Pesanan baru masuk menunggu ACC', 'success');
      }
      prevAwaitingCount = res.counts.awaiting_acc;
      data = res;
      lastSynced = formatClockOnly(new Date().toISOString());
    } catch (err) {
      if ((err as { status?: number })?.status === 401) {
        authenticated = false;
      }
    }
  }

  $effect(() => {
    if (!authenticated) return;
    void activeTab;
    void refreshOrders();

    // 5s interval + visibility pause cuts free-tier invocations by ~40%+
    const interval = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      void refreshOrders();
    }, 5000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void refreshOrders();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  });

  async function handleLogin(e: SubmitEvent) {
    e.preventDefault();
    loginError = '';
    loggingIn = true;
    try {
      await adminLogin(pinInput);
      authenticated = true;
      pinInput = '';
      prevAwaitingCount = -1;
      await refreshOrders();
    } catch (err) {
      loginError = err instanceof Error ? err.message : 'Login admin gagal.';
    } finally {
      loggingIn = false;
    }
  }

  async function handleLogout() {
    try {
      await adminLogout();
    } finally {
      authenticated = false;
      data = null;
      prevAwaitingCount = -1;
    }
  }

  async function runAction(orderCode: string, action: 'accept' | 'reject' | 'advance', reason?: string) {
    busyOrderCode = orderCode;
    try {
      await sendAdminAction(orderCode, action, reason);
      rejectTarget = null;
      rejectReason = '';
      store.showToast(
        action === 'accept'
          ? `Order ${orderCode} di-ACC & diteruskan ke dapur`
          : action === 'reject'
            ? `Order ${orderCode} ditolak`
            : `Status ${orderCode} diperbarui`,
        action === 'reject' ? 'error' : 'success'
      );
      await refreshOrders();
    } catch (err) {
      store.showToast(err instanceof Error ? err.message : 'Gagal memperbarui order.', 'error');
    } finally {
      busyOrderCode = '';
    }
  }

  const tabs = [
    { key: 'awaiting_acc', label: 'Menunggu ACC' },
    { key: 'processing', label: 'Diproses Dapur' },
    { key: 'completed', label: 'Selesai' },
    { key: 'rejected', label: 'Ditolak' },
  ] as const;

  const advanceLabels: Record<string, string> = {
    received: 'Mulai Masak',
    cooking: 'Siap Disajikan',
    serving: 'Tandai Selesai',
  };
</script>

<section class="relative z-20 mx-auto max-w-[1320px] px-4 py-10 sm:px-6 lg:px-8">
  {#if checkingAuth}
    <div class="surface-card mx-auto max-w-md p-8 text-center text-sm text-[var(--color-ink-muted)]">
      Memeriksa sesi admin...
    </div>
  {:else if !authenticated}
    <div in:fly={{ y: 20, duration: 280 }} class="surface-card mx-auto mt-10 max-w-md p-8">
      <p class="text-xs font-medium text-[var(--color-gold)]">Panel Kasir &amp; Dapur</p>
      <h1 class="mt-2 font-display text-3xl font-semibold text-[var(--color-ink)]">
        Admin Omah Pawon
      </h1>
      <p class="mt-1.5 text-sm text-[var(--color-ink-muted)]">
        Masukkan password untuk verifikasi pembayaran dan mengelola antrean dapur.
      </p>

      <form onsubmit={handleLogin} class="mt-6 flex flex-col gap-4">
        <div class="flex flex-col gap-2">
          <label for="admin-password" class="text-xs font-medium text-[var(--color-ink-muted)]">
            Password admin
          </label>
          <input
            id="admin-password"
            type="password"
            autocomplete="current-password"
            bind:value={pinInput}
            placeholder="Masukkan password admin"
            class="input-field {loginError ? 'is-error' : ''}"
          />
          {#if loginError}
            <p class="text-xs font-medium text-[var(--color-error-text)]">{loginError}</p>
          {/if}
        </div>

        <button type="submit" disabled={loggingIn || !pinInput.trim()} class="btn-gold w-full !py-3">
          {loggingIn ? 'Memverifikasi...' : 'Masuk ke Panel Admin'}
        </button>
      </form>
    </div>
  {:else}
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-display text-3xl font-semibold text-[var(--color-ink)]">
          Antrean Kasir &amp; Dapur
        </h1>
        <p class="mt-1 font-mono text-xs text-[var(--color-ink-muted)]">
          Sinkronisasi tiap 5 detik {#if lastSynced}· {lastSynced}{/if}
        </p>
      </div>

      <div class="flex items-center gap-3">
        <button
          type="button"
          onclick={() => (soundEnabled = !soundEnabled)}
          class="inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors {soundEnabled
            ? 'border-[var(--color-success)]/45 bg-[var(--color-success-soft)] text-[#A7E6C1]'
            : 'border-[var(--color-line)] text-[var(--color-ink-muted)]'}"
        >
          <Icon name={soundEnabled ? 'bell' : 'bell-off'} class="h-3.5 w-3.5" />
          {soundEnabled ? 'Notif aktif' : 'Notif bisu'}
        </button>
        <button type="button" onclick={handleLogout} class="btn-secondary !px-4 !py-2 !text-xs">
          <Icon name="logout" class="h-3.5 w-3.5" />
          Logout
        </button>
      </div>
    </div>

    <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="surface-card p-5">
        <p class="text-xs font-medium text-[var(--color-ink-muted)]">Order hari ini</p>
        <p class="tabular mt-1.5 font-display text-3xl font-semibold text-[var(--color-ink)]">
          {data?.summary.total_orders ?? 0}
        </p>
      </div>
      <div class="surface-card border-[var(--color-line-strong)] bg-[var(--color-gold-soft)] p-5">
        <p class="text-xs font-medium text-[var(--color-gold-light)]">Menunggu ACC</p>
        <p class="tabular mt-1.5 font-display text-3xl font-semibold text-[var(--color-gold-light)]">
          {data?.summary.awaiting_acc_count ?? 0}
        </p>
      </div>
      <div class="surface-card p-5">
        <p class="text-xs font-medium text-[var(--color-ink-muted)]">Omzet terkonfirmasi</p>
        <p class="tabular mt-1.5 font-display text-3xl font-semibold text-[#7DE0A6]">
          {formatRupiah(data?.summary.confirmed_revenue ?? 0)}
        </p>
      </div>
    </div>

    <div class="no-scrollbar mt-6 flex items-center gap-2 overflow-x-auto pb-1">
      {#each tabs as tab}
        {@const isActive = activeTab === tab.key}
        {@const count = data?.counts[tab.key] ?? 0}
        <button
          type="button"
          onclick={() => (activeTab = tab.key)}
          class="shrink-0 cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors {isActive
            ? 'border-[var(--color-gold)] bg-[var(--color-gold)] text-[#14100E]'
            : 'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}"
        >
          {tab.label}
          <span
            class="tabular ml-1.5 rounded-full px-1.5 py-0.5 text-xs {isActive
              ? 'bg-[#14100E]/15 text-[#14100E]'
              : tab.key === 'awaiting_acc' && count > 0
                ? 'bg-[var(--color-accent)] text-white'
                : 'text-[var(--color-ink-dim)]'}"
          >
            {count}
          </span>
        </button>
      {/each}
    </div>

    <div class="mt-5 flex flex-col gap-4">
      {#if !data || data.orders.length === 0}
        <div class="surface-card p-10 text-center text-sm text-[var(--color-ink-muted)]">
          Belum ada pesanan pada tab <strong>{tabs.find((t) => t.key === activeTab)?.label}</strong>.
        </div>
      {:else}
        {#each data.orders as entry (entry.order.order_code)}
          {@const order = entry.order}
          <article
            animate:flip={{ duration: 260 }}
            in:fly={{ y: 12, duration: 220 }}
            class="surface-card p-5 sm:p-6"
          >
            <div class="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-line)] pb-4">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-base font-semibold text-[var(--color-ink)]">
                    #{order.order_code}
                  </span>
                  <span class="rounded-full border border-[var(--color-line-strong)] bg-[var(--color-gold-soft)] px-3 py-0.5 text-xs font-medium text-[var(--color-gold-light)]">
                    {order.service_type === 'dine_in'
                      ? `Meja ${order.table_number}`
                      : SERVICE_LABELS[order.service_type]}
                  </span>
                  <span
                    class="rounded-full px-3 py-1 text-xs font-medium {order.status === 'awaiting_acc'
                      ? 'bg-[var(--color-gold)] text-[#14100E]'
                      : order.status === 'rejected'
                        ? 'bg-[var(--color-error-soft)] text-[var(--color-error-text)]'
                        : 'bg-[var(--color-success-soft)] text-[#A7E6C1]'}"
                  >
                    {STATUS_LABELS[order.status]}
                  </span>
                </div>
                <p class="mt-2 text-sm font-semibold text-[var(--color-ink)]">
                  {order.customer_name}
                  {#if order.customer_wa}
                    <span class="font-normal text-[var(--color-ink-muted)]">({order.customer_wa})</span>
                  {/if}
                </p>
                <p class="text-xs text-[var(--color-ink-muted)]">
                  {order.location_note}, masuk {formatTimeId(order.created_at)}
                </p>
              </div>

              <div class="text-right">
                <p class="text-xs text-[var(--color-ink-muted)]">
                  {PAYMENT_LABELS[order.payment_method]}
                </p>
                <p class="font-mono text-[11px] text-[var(--color-ink-dim)]">Ref: {order.payment_ref}</p>
                <p class="tabular mt-1 font-display text-2xl font-semibold text-[var(--color-gold-light)]">
                  {formatRupiah(order.total_amount)}
                </p>
              </div>
            </div>

            <div class="mt-4 space-y-2 text-sm">
              {#each entry.items as item (item.id)}
                <div class="flex flex-wrap justify-between gap-2 rounded-xl border border-[var(--color-line)] bg-[var(--color-bg-deep)] px-4 py-3">
                  <div>
                    <span class="font-semibold text-[var(--color-ink)]">{item.qty}× {item.item_name_snapshot}</span>
                    <span class="ml-1.5 text-xs text-[var(--color-ink-muted)]">
                      ({[item.spice_or_temp, ...item.addons.map((a) => `+ ${a.name}`)].join(', ')})
                    </span>
                    {#if item.note}
                      <p class="mt-0.5 text-xs italic text-[var(--color-gold-light)]">Catatan: "{item.note}"</p>
                    {/if}
                  </div>
                  <span class="tabular font-medium text-[var(--color-ink)]">{formatRupiah(item.line_total)}</span>
                </div>
              {/each}
            </div>

            {#if order.reject_reason}
              <p class="mt-3 rounded-xl border border-[var(--color-error)]/35 bg-[var(--color-error-soft)] px-4 py-2 text-xs text-[var(--color-error-text)]">
                Alasan penolakan: {order.reject_reason}
              </p>
            {/if}

            <div class="mt-4 flex flex-wrap items-center justify-end gap-3">
              {#if order.status === 'awaiting_acc'}
                {#if rejectTarget === order.order_code}
                  <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    <input
                      type="text"
                      bind:value={rejectReason}
                      placeholder="Alasan penolakan (opsional)"
                      class="input-field !py-2 sm:w-64"
                    />
                    <button
                      type="button"
                      disabled={busyOrderCode === order.order_code}
                      onclick={() => runAction(order.order_code, 'reject', rejectReason)}
                      class="btn-primary !px-4 !py-2 !text-xs"
                    >
                      Konfirmasi Tolak
                    </button>
                    <button
                      type="button"
                      onclick={() => { rejectTarget = null; rejectReason = ''; }}
                      class="btn-secondary !px-3 !py-2 !text-xs"
                    >
                      Batal
                    </button>
                  </div>
                {:else}
                  <button
                    type="button"
                    onclick={() => (rejectTarget = order.order_code)}
                    class="btn-secondary !border-[var(--color-error)]/60 !text-[var(--color-error-text)] hover:!bg-[var(--color-error-soft)]"
                  >
                    <Icon name="x" class="h-4 w-4" />
                    Tolak
                  </button>
                  <button
                    type="button"
                    disabled={busyOrderCode === order.order_code}
                    onclick={() => runAction(order.order_code, 'accept')}
                    class="btn-gold"
                  >
                    <Icon name="check" class="h-4 w-4" />
                    ACC &amp; Terima (Lunas)
                  </button>
                {/if}
              {:else if advanceLabels[order.status]}
                <button
                  type="button"
                  disabled={busyOrderCode === order.order_code}
                  onclick={() => runAction(order.order_code, 'advance')}
                  class="btn-primary"
                >
                  {advanceLabels[order.status]}
                  <Icon name="arrow-right" class="h-4 w-4" />
                </button>
              {/if}
            </div>
          </article>
        {/each}
      {/if}
    </div>
  {/if}
</section>
