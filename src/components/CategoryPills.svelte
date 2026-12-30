<script lang="ts">
  import type { Category } from '../lib/types';

  interface Props {
    active: Category | 'all';
    counts: Record<string, number>;
    onSelect: (category: Category | 'all') => void;
  }

  let { active, counts, onSelect }: Props = $props();

  const pills: { value: Category | 'all'; label: string }[] = [
    { value: 'all', label: 'Semua Menu' },
    { value: 'sarapan', label: 'Sarapan' },
    { value: 'makan_siang', label: 'Makan Siang' },
    { value: 'makan_malam', label: 'Makan Malam' },
    { value: 'minuman', label: 'Minuman' },
  ];

  let container: HTMLDivElement | null = null;
  let indicatorX = $state(0);
  let indicatorW = $state(0);
  let ready = $state(false);

  $effect(() => {
    void active;
    if (!container) return;
    const btn = container.querySelector<HTMLButtonElement>(`[data-pill="${active}"]`);
    if (btn) {
      indicatorX = btn.offsetLeft;
      indicatorW = btn.offsetWidth;
      ready = true;
    }
  });
</script>

<div class="no-scrollbar overflow-x-auto py-1">
  <div
    bind:this={container}
    class="relative inline-flex min-w-max items-center gap-1 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] p-1.5"
  >
    {#if ready}
      <span
        class="pointer-events-none absolute bottom-1.5 left-0 top-1.5 rounded-full bg-[var(--color-gold)] transition-[transform,width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
        style="width: {indicatorW}px; transform: translateX({indicatorX}px);"
      ></span>
    {/if}

    {#each pills as pill (pill.value)}
      <button
        type="button"
        data-pill={pill.value}
        onclick={() => onSelect(pill.value)}
        class="relative z-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 {active === pill.value
          ? 'text-[#14100E]'
          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'}"
      >
        {pill.label}
        <span
          class="tabular ml-1.5 text-xs {active === pill.value
            ? 'text-[#14100E]/70'
            : 'text-[var(--color-ink-dim)]'}"
        >
          {counts[pill.value] ?? 0}
        </span>
      </button>
    {/each}
  </div>
</div>
