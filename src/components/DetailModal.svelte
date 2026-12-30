<script lang="ts">
  import { fade, scale } from 'svelte/transition';
  import DishVisual from './DishVisual.svelte';
  import Icon from './Icon.svelte';
  import { formatRupiah } from '../lib/format';
  import {
    CATEGORY_LABELS,
    SPICE_OPTIONS,
    TEMP_OPTIONS,
    type Addon,
    type MenuItem,
  } from '../lib/types';

  interface Props {
    item: MenuItem;
    addons: Addon[];
    onClose: () => void;
    onAdd: (payload: {
      item: MenuItem;
      qty: number;
      spiceOrTemp: string;
      addons: { slug: string; name: string; price: number }[];
      note: string;
      goToCart: boolean;
    }) => void;
  }

  let { item, addons, onClose, onAdd }: Props = $props();

  let isDrink = $derived(item.category === 'minuman');
  let optionsList = $derived(isDrink ? TEMP_OPTIONS : SPICE_OPTIONS);
  let spiceOrTemp = $state('');
  let selectedAddonSlugs = $state<string[]>([]);
  let note = $state('');
  let qty = $state(1);

  $effect(() => {
    spiceOrTemp = item.category === 'minuman' ? TEMP_OPTIONS[0] : SPICE_OPTIONS[1];
    selectedAddonSlugs = [];
    note = '';
    qty = 1;
  });

  let selectedAddons = $derived(addons.filter((a) => selectedAddonSlugs.includes(a.slug)));
  let unitTotal = $derived(
    item.price + selectedAddons.reduce((sum, addon) => sum + addon.price, 0)
  );
  let grandTotal = $derived(unitTotal * qty);

  function toggleAddon(slug: string) {
    if (selectedAddonSlugs.includes(slug)) {
      selectedAddonSlugs = selectedAddonSlugs.filter((s) => s !== slug);
    } else {
      selectedAddonSlugs = [...selectedAddonSlugs, slug];
    }
  }

  function submit(goToCart: boolean) {
    onAdd({
      item,
      qty,
      spiceOrTemp,
      addons: selectedAddons.map((a) => ({ slug: a.slug, name: a.name, price: a.price })),
      note,
      goToCart,
    });
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') onClose();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div
  transition:fade={{ duration: 180 }}
  class="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm"
  role="dialog"
  aria-modal="true"
  aria-label={item.name}
>
  <button
    type="button"
    class="absolute inset-0 cursor-default"
    aria-label="Tutup modal"
    onclick={onClose}
  ></button>

  <div
    transition:scale={{ start: 0.94, duration: 240 }}
    class="surface-card relative z-10 flex max-h-[90dvh] w-full max-w-[940px] flex-col overflow-y-auto shadow-[0_32px_70px_-20px_rgba(0,0,0,0.85)] md:grid md:grid-cols-[0.95fr_1.15fr]"
  >
    <button
      type="button"
      onclick={onClose}
      aria-label="Tutup detail menu"
      class="absolute right-4 top-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--color-line)] bg-[#14100E]/85 text-[var(--color-ink)] backdrop-blur-sm transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
    >
      <Icon name="x" class="h-4 w-4" />
    </button>

    <div class="flex shrink-0 flex-col gap-4 border-b border-[var(--color-line)] bg-[var(--color-bg-deep)] p-4 sm:p-5 md:shrink md:border-b-0 md:border-r">
      <div class="group relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl border border-[var(--color-line)]">
        <DishVisual slug={item.slug} category={item.category} name={item.name} eager />
        {#if item.badge}
          <span
            class="absolute left-3 top-3 rounded-full border border-[var(--color-line-strong)] bg-[#14100E]/85 px-3 py-1 text-xs font-medium text-[var(--color-gold-light)] backdrop-blur-sm"
          >
            {item.badge}
          </span>
        {/if}
      </div>

      <div class="grid grid-cols-3 gap-2 border-t border-[var(--color-line)] pt-4 text-center">
        <div>
          <p class="text-xs font-semibold text-[var(--color-ink)]">{item.region}</p>
          <p class="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">Asal</p>
        </div>
        <div>
          <p class="tabular text-xs font-semibold text-[var(--color-ink)]">{item.calories} kkal</p>
          <p class="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">Energi</p>
        </div>
        <div>
          <p class="tabular inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-ink)]">
            <Icon name="star" class="h-3 w-3 text-[var(--color-gold)]" />
            {item.rating.toFixed(1)}
          </p>
          <p class="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">Rating</p>
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-5 p-6">
      <div>
        <span class="text-xs font-medium text-[var(--color-gold)]">
          {CATEGORY_LABELS[item.category]}
        </span>
        <h2 class="mt-1 font-display text-2xl font-semibold text-[var(--color-ink)] sm:text-3xl">
          {item.name}
        </h2>
        <p class="tabular mt-1.5 text-2xl font-semibold text-[var(--color-gold-light)]">
          {formatRupiah(item.price)}
        </p>
        <p class="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
          {item.description}
        </p>
      </div>

      <div>
        <p class="mb-2 text-sm font-medium text-[var(--color-ink)]">
          {isDrink ? 'Penyajian / Es' : 'Tingkat Kepedasan'}
        </p>
        <div class="flex flex-wrap gap-2">
          {#each optionsList as opt}
            <button
              type="button"
              onclick={() => (spiceOrTemp = opt)}
              class="cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium transition-colors {spiceOrTemp === opt
                ? 'border-[var(--color-gold)] bg-[var(--color-gold)] text-[#14100E]'
                : 'border-[var(--color-line)] bg-[var(--color-bg-deep)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)]'}"
            >
              {opt}
            </button>
          {/each}
        </div>
      </div>

      {#if !isDrink && addons.length > 0}
        <div>
          <p class="mb-2 text-sm font-medium text-[var(--color-ink)]">Pelengkap</p>
          <div class="divide-y divide-[var(--color-line)] rounded-2xl border border-[var(--color-line)] bg-[var(--color-bg-deep)]">
            {#each addons as addon (addon.slug)}
              {@const checked = selectedAddonSlugs.includes(addon.slug)}
              <button
                type="button"
                onclick={() => toggleAddon(addon.slug)}
                class="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-white/[0.03]"
              >
                <span class="flex min-w-0 items-center gap-3 text-[var(--color-ink)]">
                  <span
                    class="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors {checked
                      ? 'border-[var(--color-gold)] bg-[var(--color-gold)] text-[#14100E]'
                      : 'border-[var(--color-ink-dim)]'}"
                  >
                    {#if checked}<Icon name="check" class="h-3 w-3" />{/if}
                  </span>
                  <span class="leading-snug">{addon.name}</span>
                </span>
                <span class="tabular shrink-0 whitespace-nowrap text-xs font-medium text-[var(--color-gold)]">
                  + {formatRupiah(addon.price)}
                </span>
              </button>
            {/each}
          </div>
        </div>
      {/if}

      <div class="flex flex-col gap-1.5">
        <label for="detail-note" class="text-sm font-medium text-[var(--color-ink)]">
          Catatan untuk dapur
        </label>
        <input
          id="detail-note"
          type="text"
          maxlength="200"
          bind:value={note}
          placeholder="Bumbu agak banyak, tanpa daun bawang..."
          class="input-field"
        />
      </div>

      <div class="mt-auto flex flex-wrap items-center gap-3 border-t border-[var(--color-line)] pt-4">
        <div
          class="inline-flex items-center rounded-full border border-[var(--color-line)] bg-[var(--color-bg-deep)]"
        >
          <button
            type="button"
            onclick={() => (qty = Math.max(1, qty - 1))}
            class="flex h-10 w-10 cursor-pointer items-center justify-center text-[var(--color-ink)] hover:text-[var(--color-gold)]"
            aria-label="Kurangi jumlah"
          >
            <Icon name="minus" class="h-3.5 w-3.5" />
          </button>
          <span class="tabular w-8 text-center text-sm font-semibold">{qty}</span>
          <button
            type="button"
            onclick={() => (qty = Math.min(99, qty + 1))}
            class="flex h-10 w-10 cursor-pointer items-center justify-center text-[var(--color-ink)] hover:text-[var(--color-gold)]"
            aria-label="Tambah jumlah"
          >
            <Icon name="plus" class="h-3.5 w-3.5" />
          </button>
        </div>

        <button type="button" onclick={() => submit(false)} class="btn-secondary flex-1">
          + Keranjang
        </button>

        <button type="button" onclick={() => submit(true)} class="btn-primary flex-[1.4]">
          <span class="tabular">Pesan · {formatRupiah(grandTotal)}</span>
        </button>
      </div>
    </div>
  </div>
</div>
