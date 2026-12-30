<script lang="ts">
  import DishVisual from './DishVisual.svelte';
  import Icon from './Icon.svelte';
  import { flyToCart } from '../lib/fly';
  import { formatRupiah } from '../lib/format';
  import type { MenuItem } from '../lib/types';

  interface Props {
    items: MenuItem[];
    onOpenDetail: (item: MenuItem) => void;
    onQuickAdd: (item: MenuItem) => void;
  }

  let { items, onOpenDetail, onQuickAdd }: Props = $props();

  let activeIdx = $state(1);
  let spread = $state(false);
  let dragOffsetX = $state(0);
  let isDragging = $state(false);

  let dragStartX = 0;
  let dragStartY = 0;
  let dragPointerId: number | null = null;
  let didSwipe = false;
  const SWIPE_THRESHOLD = 48;

  let deckItems = $derived(items.slice(0, 4));

  function cardStyle(index: number): string {
    const diff = index - activeIdx;
    const followX = isDragging && diff === 0 ? dragOffsetX : isDragging ? dragOffsetX * 0.18 : 0;
    const followRot = isDragging && diff === 0 ? dragOffsetX * 0.045 : 0;
    const rot = diff * (spread ? 12 : 7.5) + followRot;
    const tx = diff * (spread ? 98 : 62) + followX;
    const ty = Math.abs(diff) * (spread ? 16 : 12);
    const sc = diff === 0 ? 1.03 : 0.89 - Math.abs(diff) * 0.04;
    const z = 30 - Math.abs(diff) * 5;
    const op = Math.abs(diff) > 2 ? 0.55 : 1;
    return `transform: translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc}); z-index: ${z}; opacity: ${op};`;
  }

  function prev() {
    activeIdx = activeIdx === 0 ? deckItems.length - 1 : activeIdx - 1;
  }

  function next() {
    activeIdx = (activeIdx + 1) % deckItems.length;
  }

  function onPointerDown(e: PointerEvent) {
    if (deckItems.length <= 1) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement | null)?.closest('button')) return;
    dragPointerId = e.pointerId;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragOffsetX = 0;
    didSwipe = false;
    isDragging = false;
  }

  function onPointerMove(e: PointerEvent) {
    if (dragPointerId !== e.pointerId) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (!isDragging) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        dragPointerId = null;
        return;
      }
      isDragging = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    dragOffsetX = Math.max(-180, Math.min(180, dx));
    didSwipe = true;
  }

  function onPointerEnd(e: PointerEvent) {
    if (dragPointerId !== e.pointerId) return;
    const finalX = dragOffsetX;
    const wasDragging = isDragging;
    dragPointerId = null;
    isDragging = false;
    dragOffsetX = 0;
    if (wasDragging) {
      if (finalX <= -SWIPE_THRESHOLD) next();
      else if (finalX >= SWIPE_THRESHOLD) prev();
      // Reset flag after click fires on pointerup
      setTimeout(() => { didSwipe = false; }, 0);
    }
  }
</script>

<div class="flex flex-col items-center">
  <div
    class="relative flex h-[390px] w-full max-w-[480px] select-none touch-pan-y items-center justify-center sm:h-[430px] [&_img]:pointer-events-none"
    style="perspective: 1100px;"
    role="region"
    aria-label="Tumpukan kartu hidangan unggulan, geser kiri atau kanan"
    onpointerenter={() => (spread = true)}
    onpointerleave={() => (spread = false)}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerEnd}
    onpointercancel={onPointerEnd}
  >
    {#each deckItems as dish, idx (dish.slug)}
      {@const isFront = idx === activeIdx}
      <div
        role="button"
        tabindex="0"
        style={cardStyle(idx)}
        ondragstart={(e) => e.preventDefault()}
        onclick={() => {
          if (didSwipe) return;
          if (isFront) onOpenDetail(dish);
          else activeIdx = idx;
        }}
        onkeydown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (isFront) onOpenDetail(dish);
            else activeIdx = idx;
          }
        }}
        class="group absolute h-[340px] w-[245px] overflow-hidden rounded-[22px] border bg-[var(--color-surface)] shadow-[0_28px_54px_-22px_rgba(0,0,0,0.8)] sm:h-[372px] sm:w-[272px] {isDragging
          ? 'cursor-grabbing transition-none'
          : 'cursor-grab transition-[transform,border-color,opacity] duration-[620ms] ease-[cubic-bezier(0.32,0.72,0,1)]'} {isFront
          ? 'border-[var(--color-gold)]'
          : 'border-[var(--color-line)]'}"
      >
        <div class="relative h-[62%] w-full overflow-hidden">
          <DishVisual slug={dish.slug} category={dish.category} name={dish.name} eager />
          {#if dish.badge}
            <span
              class="absolute left-3 top-3 rounded-full bg-[#14100E]/85 px-2.5 py-1 text-[11px] font-medium text-[var(--color-gold-light)] backdrop-blur-sm"
            >
              {dish.badge}
            </span>
          {/if}
        </div>

        <div class="flex h-[38%] flex-col justify-between p-4">
          <div>
            <p class="text-[11px] text-[var(--color-gold)]">{dish.region}</p>
            <h3 class="mt-0.5 line-clamp-1 font-display text-lg font-semibold text-[var(--color-ink)]">
              {dish.name}
            </h3>
          </div>

          <div class="flex items-center justify-between gap-2 border-t border-[var(--color-line)] pt-2.5">
            <span class="tabular text-sm font-semibold text-[var(--color-ink)]">
              {formatRupiah(dish.price)}
            </span>
            <button
              type="button"
              onclick={(e) => {
                e.stopPropagation();
                flyToCart(e.currentTarget as HTMLElement);
                onQuickAdd(dish);
              }}
              class="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--color-accent)] px-3 py-1.5 text-[11px] font-semibold text-white transition-transform duration-150 hover:bg-[var(--color-accent-hover)] active:scale-95"
            >
              <Icon name="plus" class="h-3 w-3" />
              Pesan
            </button>
          </div>
        </div>
      </div>
    {/each}
  </div>

  {#if deckItems.length > 1}
    <div class="mt-4 flex items-center gap-3">
      <button
        type="button"
        onclick={prev}
        aria-label="Kartu sebelumnya"
        class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] transition-colors hover:border-[var(--color-gold)] hover:text-[var(--color-gold-light)]"
      >
        <Icon name="arrow-left" class="h-4 w-4" />
      </button>
      <div class="flex items-center gap-1.5">
        {#each deckItems as _, idx}
          <button
            type="button"
            onclick={() => (activeIdx = idx)}
            aria-label={`Pilih kartu ${idx + 1}`}
            class="h-2 cursor-pointer rounded-full transition-all duration-300 {activeIdx === idx
              ? 'w-6 bg-[var(--color-gold)]'
              : 'w-2 bg-[var(--color-ink-dim)] hover:bg-[var(--color-ink-muted)]'}"
          ></button>
        {/each}
      </div>
      <button
        type="button"
        onclick={next}
        aria-label="Kartu berikutnya"
        class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] transition-colors hover:border-[var(--color-gold)] hover:text-[var(--color-gold-light)]"
      >
        <Icon name="arrow-right" class="h-4 w-4" />
      </button>
    </div>
  {/if}
</div>
