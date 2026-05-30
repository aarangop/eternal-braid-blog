<script lang="ts">
	import '../app.css';
	import { theme, palette } from '$lib/stores/theme';
</script>

<div class="eb min-h-dvh" data-theme={$theme} data-palette={$palette}>
	<slot />
</div>
