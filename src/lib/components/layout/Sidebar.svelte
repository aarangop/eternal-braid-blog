<script lang="ts">
  import ThemeToggle from '../ui/ThemeToggle.svelte';
  import Wordmark from '../ui/Wordmark.svelte';
</script>

<aside class="sticky top-[60px] flex flex-col gap-[22px]">
  <Wordmark size={17} />
  <div class="font-serif italic text-[15px] text-eb-ink-faint leading-[1.5] max-w-[220px]">
    Essays, reflections, or random thoughts about consciousness, science, music, arts, ethics.
  </div>
  <div class="h-px bg-eb-rule w-[60px]"></div>
  <ThemeToggle />
  <div class="mono mt-auto text-[11px] text-eb-ink-faint tracking-[0.08px] leading-[1.7]">
    ANDRES · 2026<br />
  </div>
</aside>
