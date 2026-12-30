<script lang="ts">
  interface Props {
    enabled: boolean;
  }

  let { enabled }: Props = $props();
  let canvas = $state<HTMLCanvasElement | null>(null);

  interface Flake {
    x: number;
    y: number;
    r: number;
    vy: number;
    vx: number;
    drift: number;
    phase: number;
    alpha: number;
    warm: boolean;
  }

  $effect(() => {
    const el = canvas;
    if (!el || !enabled) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    // Skip ambient particles on very low-core devices or data-saver mode
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) {
      return;
    }

    const ctx = el.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    let lastDraw = 0;
    let running = false;
    const FRAME_INTERVAL = 1000 / 30; // smooth 30fps ambient snowfall, half the GPU cost

    const count = window.innerWidth < 640 ? 20 : 38;
    const flakes: Flake[] = [];

    function seedFlakes() {
      flakes.length = 0;
      for (let i = 0; i < count; i += 1) {
        flakes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 1.0 + Math.random() * 2.0,
          vy: 14 + Math.random() * 22,
          vx: -5 + Math.random() * 10,
          drift: 6 + Math.random() * 12,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.14 + Math.random() * 0.34,
          warm: i % 5 === 0,
        });
      }
    }

    function resize() {
      if (!el || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      // DPR 1 keeps soft snow fast on budget/Retina phones (75% fewer pixels filled)
      el.width = width;
      el.height = height;
      el.style.width = `${width}px`;
      el.style.height = `${height}px`;
      if (flakes.length === 0) seedFlakes();
    }

    function tick(now: number) {
      if (!ctx || !running) return;
      const elapsed = now - lastDraw;
      if (elapsed >= FRAME_INTERVAL) {
        const dt = Math.min(0.08, lastDraw ? elapsed / 1000 : 0.033);
        lastDraw = now;
        ctx.clearRect(0, 0, width, height);

        const t = now * 0.0005;
        for (let i = 0; i < flakes.length; i += 1) {
          const f = flakes[i];
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(t + f.phase) * f.drift) * dt;

          if (f.y > height + 6) {
            f.y = -6;
            f.x = Math.random() * width;
          }
          if (f.x < -10) f.x = width + 10;
          if (f.x > width + 10) f.x = -10;

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = f.warm
            ? `rgba(226, 163, 67, ${f.alpha})`
            : `rgba(243, 236, 225, ${f.alpha})`;
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(tick);
    }

    function start() {
      if (running || document.hidden) return;
      running = true;
      lastDraw = 0;
      raf = requestAnimationFrame(tick);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    function onVisibility() {
      if (document.hidden) stop();
      else start();
    }

    resize();
    start();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      ctx.clearRect(0, 0, width, height);
    };
  });
</script>

{#if enabled}
  <canvas
    bind:this={canvas}
    class="no-print pointer-events-none fixed inset-0 z-10"
    aria-hidden="true"
  ></canvas>
{/if}
