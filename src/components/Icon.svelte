<script lang="ts">
  interface Props {
    name:
      | 'search'
      | 'cart'
      | 'table'
      | 'arrow-right'
      | 'arrow-left'
      | 'check'
      | 'x'
      | 'plus'
      | 'minus'
      | 'star'
      | 'snow'
      | 'printer'
      | 'bell'
      | 'bell-off'
      | 'flame'
      | 'clock'
      | 'logout';
    class?: string;
  }

  let { name, class: className = 'h-4 w-4' }: Props = $props();
</script>

<svg
  class={className}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.75"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if name === 'search'}
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.6-3.6" />
  {:else if name === 'cart'}
    <path d="M6 6h15l-1.5 9h-12z" />
    <path d="M6 6L5 3H2" />
    <circle cx="9" cy="20" r="1.2" />
    <circle cx="18" cy="20" r="1.2" />
  {:else if name === 'table'}
    <path d="M3 10h18" />
    <path d="M5 10v8M19 10v8M12 10v8" />
    <path d="M4 10l2-4h12l2 4" />
  {:else if name === 'arrow-right'}
    <path d="M5 12h14" />
    <path d="M13 6l6 6-6 6" />
  {:else if name === 'arrow-left'}
    <path d="M19 12H5" />
    <path d="M11 6l-6 6 6 6" />
  {:else if name === 'check'}
    <path d="M5 12.5l4.2 4.2L19 7" />
  {:else if name === 'x'}
    <path d="M6 6l12 12M18 6L6 18" />
  {:else if name === 'plus'}
    <path d="M12 5v14M5 12h14" />
  {:else if name === 'minus'}
    <path d="M5 12h14" />
  {:else if name === 'star'}
    <path d="M12 3l2.6 5.6 6.2.8-4.5 4.3 1.1 6.2L12 17l-5.4 2.9 1.1-6.2L3.2 9.4l6.2-.8z" />
  {:else if name === 'snow'}
    <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1" />
  {:else if name === 'printer'}
    <path d="M6 9V3h12v6" />
    <path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2" />
    <rect x="6" y="14" width="12" height="7" />
  {:else if name === 'bell'}
    <path d="M6 8a6 6 0 1112 0c0 7 3 7 3 9H3c0-2 3-2 3-9" />
    <path d="M10 21a2 2 0 004 0" />
  {:else if name === 'bell-off'}
    <path d="M6 8a6 6 0 019.6-4.8" />
    <path d="M18 11c0 3 1.2 4.5 2 6H4c.7-1.3 2-2.7 2-7" />
    <path d="M3 3l18 18" />
  {:else if name === 'flame'}
    <path d="M12 3c2 3 5 5.5 5 10a5 5 0 01-10 0c0-2.5 1.3-4.5 2.5-6 .2 1.8 1.4 2.7 2.5 2.5-.4-2.4.1-4.8 0-6.5z" />
  {:else if name === 'clock'}
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.5 2" />
  {:else if name === 'logout'}
    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
    <path d="M16 17l5-5-5-5M21 12H9" />
  {/if}
</svg>
