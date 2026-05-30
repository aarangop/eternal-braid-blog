<script lang="ts">
  import { dev } from '$app/environment';
  import { palette, theme } from '$lib/stores/theme';
  import { injectAnalytics } from '@vercel/analytics/sveltekit';
  import '../app.css';

  injectAnalytics({ mode: dev ? 'development' : 'production' });
</script>

<div class="eb min-h-dvh" data-theme={$theme} data-palette={$palette}>
  <slot />
</div>
