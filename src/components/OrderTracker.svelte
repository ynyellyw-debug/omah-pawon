<script lang="ts">
  import Icon from './Icon.svelte';
  import type { OrderStatus } from '../lib/types';

  interface Props {
    status: OrderStatus;
    tableLabel: string;
  }

  let { status, tableLabel }: Props = $props();

  const steps: { status: OrderStatus; title: string; subtitle: string }[] = [
    { status: 'received', title: 'Diterima', subtitle: 'Pembayaran lunas' },
    { status: 'cooking', title: 'Dimasak', subtitle: 'Koki sedang olah' },
    { status: 'serving', title: 'Disajikan', subtitle: 'Siap diantar' },
    { status: 'completed', title: 'Selesai', subtitle: 'Selamat menikmati' },
  ];

  const orderIndex: Record<OrderStatus, number> = {
    awaiting_acc: -1,
    rejected: -1,
    received: 0,
    cooking: 1,
    serving: 2,
    completed: 3,
  };

  let currentIdx = $derived(orderIndex[status] ?? -1);
  let fillPct = $derived(currentIdx < 0 ? 0 : Math.round(((currentIdx + 1) / 4) * 100));
</script>

<div class="rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 sm:p-5">
  <div class="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
    <div
      class="h-full rounded-full bg-[var(--color-gold)] transition-[width] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
      style="width: {fillPct}%;"
    ></div>
  </div>

  <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
    {#each steps as step, idx}
      {@const isDone = currentIdx > idx || (currentIdx === idx && status === 'completed')}
      {@const isActive = currentIdx === idx && status !== 'completed'}
      <div
        class="rounded-xl border p-3 transition-colors duration-300 {isActive
          ? 'border-[var(--color-gold)] bg-[var(--color-gold-soft)]'
          : isDone
            ? 'border-[var(--color-success)]/45 bg-[var(--color-success-soft)]'
            : 'border-[var(--color-line)] bg-white/[0.02]'}"
      >
        <div class="flex items-center gap-1.5">
          {#if isDone}
            <Icon name="check" class="h-3.5 w-3.5 text-[#7DE0A6]" />
          {:else}
            <span
              class="tabular font-mono text-[11px] {isActive
                ? 'text-[var(--color-gold-light)]'
                : 'text-[var(--color-ink-dim)]'}"
            >
              0{idx + 1}
            </span>
          {/if}
          <p
            class="text-sm font-semibold {isActive
              ? 'text-[var(--color-gold-light)]'
              : isDone
                ? 'text-[#A7E6C1]'
                : 'text-[var(--color-ink-muted)]'}"
          >
            {step.title}
          </p>
        </div>
        <p class="mt-1 text-[11px] text-[var(--color-ink-muted)]">
          {step.status === 'serving' ? `Menuju ${tableLabel}` : step.subtitle}
        </p>
      </div>
    {/each}
  </div>
</div>
