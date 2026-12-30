<script lang="ts">
  import { getDishImage } from '../lib/visuals';
  import type { Category } from '../lib/types';

  interface Props {
    slug: string;
    category: Category;
    name: string;
    class?: string;
    eager?: boolean;
  }

  let { slug, category, name, class: className = '', eager = false }: Props = $props();
  let src = $derived(getDishImage(slug, category));
</script>

<div class="relative h-full w-full overflow-hidden bg-[#191310] {className}">
  <img
    {src}
    alt={name}
    loading={eager ? 'eager' : 'lazy'}
    decoding="async"
    class="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
  />
  <div
    class="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14100E]/55 via-transparent to-transparent"
  ></div>
</div>
