<script lang="ts">
  import { fly } from 'svelte/transition';
  import Icon from './Icon.svelte';
  import { store } from '../lib/cart.svelte';
</script>

{#if store.toast}
  <div class="no-print pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
    <div
      transition:fly={{ y: 18, duration: 220 }}
      role="status"
      aria-live="polite"
      class="pointer-events-auto flex items-center gap-3 rounded-full border px-5 py-3 text-sm font-medium shadow-xl {store.toast.tone === 'success'
        ? 'border-[var(--color-success)]/45 bg-[#12261B] text-[#A7E6C1]'
        : 'border-[var(--color-error)]/45 bg-[#2A1416] text-[var(--color-error-text)]'}"
    >
      <Icon name={store.toast.tone === 'success' ? 'check' : 'x'} class="h-4 w-4" />
      <span>{store.toast.message}</span>
    </div>
  </div>
{/if}
