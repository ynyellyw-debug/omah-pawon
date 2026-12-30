<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import Icon from './Icon.svelte';
  import { store } from '../lib/cart.svelte';
  import type { ServiceType } from '../lib/types';

  interface Props {
    open: boolean;
    onClose: () => void;
    onConfirmed?: () => void;
  }

  let { open, onClose, onConfirmed }: Props = $props();

  let serviceType = $state<ServiceType>(store.session.serviceType || 'dine_in');
  let tableNum = $state(store.session.tableNumber ?? 5);
  let customInput = $state(String(store.session.tableNumber ?? 5));
  let errorMsg = $state('');

  $effect(() => {
    if (open) {
      serviceType = store.session.serviceType || 'dine_in';
      tableNum = store.session.tableNumber ?? 5;
      customInput = String(tableNum);
      errorMsg = '';
    }
  });

  function pickTable(n: number) {
    tableNum = n;
    customInput = String(n);
    errorMsg = '';
  }

  function apply() {
    if (serviceType === 'dine_in') {
      const parsed = Number(customInput);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 99) {
        errorMsg = 'Masukkan nomor meja 1 sampai 99.';
        return;
      }
      store.setService('dine_in', parsed);
      store.showToast(`Meja ${parsed} aktif`, 'success');
    } else {
      store.setService(serviceType, null);
      store.showToast(
        serviceType === 'delivery' ? 'Mode Pesan Antar aktif' : 'Mode Ambil Sendiri aktif',
        'success'
      );
    }
    onClose();
    onConfirmed?.();
  }
</script>

{#if open}
  <div
    transition:fade={{ duration: 180 }}
    class="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
    role="dialog"
    aria-modal="true"
    aria-label="Pilih nomor meja atau layanan"
  >
    <button
      type="button"
      class="flex-1 cursor-default"
      aria-label="Tutup panel meja"
      onclick={onClose}
    ></button>

    <aside
      transition:fly={{ x: 420, duration: 360 }}
      class="flex h-full w-full max-w-[410px] flex-col border-l border-[var(--color-line-strong)] bg-[#191310] p-6 shadow-2xl sm:p-7"
    >
      <div class="flex items-center justify-between border-b border-[var(--color-line)] pb-4">
        <div>
          <h2 class="font-display text-2xl font-semibold text-[var(--color-ink)]">
            Pilih Nomor Meja
          </h2>
          <p class="mt-0.5 text-xs text-[var(--color-ink-muted)]">
            Tanpa login, langsung mulai memesan.
          </p>
        </div>
        <button
          type="button"
          onclick={onClose}
          aria-label="Tutup"
          class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--color-line)] text-[var(--color-ink)] hover:border-[var(--color-gold)] hover:text-[var(--color-gold-light)]"
        >
          <Icon name="x" class="h-4 w-4" />
        </button>
      </div>

      <div class="mt-5 grid grid-cols-3 gap-2">
        {#each [
          { id: 'dine_in', label: 'Makan di Meja' },
          { id: 'delivery', label: 'Pesan Antar' },
          { id: 'pickup', label: 'Ambil Sendiri' },
        ] as mode}
          <button
            type="button"
            onclick={() => { serviceType = mode.id as ServiceType; errorMsg = ''; }}
            class="cursor-pointer rounded-full border py-2 text-xs font-medium transition-colors {serviceType === mode.id
              ? 'border-[var(--color-gold)] bg-[var(--color-gold)] text-[#14100E]'
              : 'border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}"
          >
            {mode.label}
          </button>
        {/each}
      </div>

      {#if serviceType === 'dine_in'}
        <div class="mt-6">
          <p class="mb-3 text-xs font-medium text-[var(--color-ink-muted)]">
            Pilih cepat (Meja 1–12)
          </p>
          <div class="grid grid-cols-4 gap-2.5">
            {#each [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as num}
              <button
                type="button"
                onclick={() => pickTable(num)}
                class="tabular flex h-12 cursor-pointer items-center justify-center rounded-full border text-sm font-semibold transition-[transform,background-color,border-color] duration-200 {Number(customInput) === num
                  ? 'scale-105 border-[var(--color-gold)] bg-[var(--color-gold)] text-[#14100E]'
                  : 'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-line-strong)]'}"
              >
                {num}
              </button>
            {/each}
          </div>

          <div class="mt-5 flex flex-col gap-1.5">
            <label for="drawer-table-input" class="text-xs font-medium text-[var(--color-ink-muted)]">
              Atau ketik nomor meja (1–99)
            </label>
            <input
              id="drawer-table-input"
              type="number"
              min="1"
              max="99"
              inputmode="numeric"
              bind:value={customInput}
              oninput={() => (errorMsg = '')}
              class="input-field tabular text-center text-lg font-semibold {errorMsg ? 'is-error' : ''}"
            />
            {#if errorMsg}
              <p class="text-xs text-[var(--color-accent)]">{errorMsg}</p>
            {/if}
          </div>
        </div>
      {:else if serviceType === 'delivery'}
        <div class="mt-6 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 text-sm text-[var(--color-ink-muted)]">
          <p class="font-semibold text-[var(--color-ink)]">Pesan Antar Omah Pawon</p>
          <p class="mt-1.5 text-xs leading-relaxed">
            Biaya antar flat Rp 10.000. Nama, nomor WhatsApp, dan alamat diisi saat checkout.
          </p>
        </div>
      {:else}
        <div class="mt-6 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 text-sm text-[var(--color-ink-muted)]">
          <p class="font-semibold text-[var(--color-ink)]">Ambil Sendiri di Kasir</p>
          <p class="mt-1.5 text-xs leading-relaxed">
            Gratis biaya layanan. Pesanan disiapkan hangat untuk langsung diambil.
          </p>
        </div>
      {/if}

      <div class="mt-auto border-t border-[var(--color-line)] pt-5">
        <button type="button" onclick={apply} class="btn-primary w-full !py-3.5">
          {serviceType === 'dine_in'
            ? `Gunakan Meja ${customInput || '?'}`
            : 'Lanjut ke Menu'}
        </button>
      </div>
    </aside>
  </div>
{/if}
