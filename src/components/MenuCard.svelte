<script lang="ts">
  import DishVisual from './DishVisual.svelte';
  import Icon from './Icon.svelte';
  import { flyToCart } from '../lib/fly';
  import { formatRupiah } from '../lib/format';
  import { CATEGORY_LABELS, type MenuItem } from '../lib/types';

  interface Props {
    item: MenuItem;
    onOpenDetail: (item: MenuItem) => void;
    onQuickAdd: (item: MenuItem) => void;
  }

  let { item, onOpenDetail, onQuickAdd }: Props = $props();

  function handleAdd(e: MouseEvent) {
    flyToCart(e.currentTarget as HTMLElement);
    onQuickAdd(item);
  }
</script>

<article
  class="surface-card cv-card group flex h-full flex-col overflow-hidden transition-[transform,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[var(--color-line-strong)]"
>
  <button
    type="button"
    onclick={() => onOpenDetail(item)}
    class="relative aspect-[4/3] w-full shrink-0 cursor-pointer overflow-hidden text-left"
  >
    <DishVisual slug={item.slug} category={item.category} name={item.name} />

    {#if item.badge}
      <span
        class="absolute left-3 top-3 rounded-full border border-[var(--color-line-strong)] bg-[#14100E]/90 px-2.5 py-1 text-[11px] font-medium text-[var(--color-gold-light)]"
      >
        {item.badge}
      </span>
    {/if}

    <span
      class="tabular absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#14100E]/90 px-2.5 py-0.5 text-[11px] font-medium text-[var(--color-ink)]"
    >
      <Icon name="star" class="h-3 w-3 text-[var(--color-gold)]" />
      {item.rating.toFixed(1)}
    </span>
  </button>

  <div class="flex flex-1 flex-col gap-2 p-4">
    <p class="text-[11px] font-medium text-[var(--color-gold)]">
      {item.region}, {CATEGORY_LABELS[item.category]}
    </p>

    <button
      type="button"
      onclick={() => onOpenDetail(item)}
      class="cursor-pointer text-left font-display text-lg font-semibold leading-snug text-[var(--color-ink)] transition-colors hover:text-[var(--color-gold-light)]"
    >
      {item.name}
    </button>

    <p class="line-clamp-2 flex-1 text-xs leading-relaxed text-[var(--color-ink-muted)]">
      {item.description}
    </p>

    <div class="mt-2 flex items-center justify-between gap-2 border-t border-[var(--color-line)] pt-3">
      <span class="tabular text-base font-semibold text-[var(--color-ink)]">
        {formatRupiah(item.price)}
      </span>
      <button
        type="button"
        onclick={handleAdd}
        class="btn-secondary !border-[var(--color-line-strong)] !px-3.5 !py-1.5 !text-xs hover:!border-[var(--color-accent)] hover:!bg-[var(--color-accent)] hover:!text-white"
      >
        <Icon name="plus" class="h-3.5 w-3.5" />
        Pesan
      </button>
    </div>
  </div>
</article>
