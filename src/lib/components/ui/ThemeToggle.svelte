<script lang="ts">
	import { theme, toggleTheme } from '$lib/stores/theme';
	import SunIcon from '../svg/SunIcon.svelte';
	import MoonIcon from '../svg/MoonIcon.svelte';
</script>

<button class="icon-btn" on:click={toggleTheme} title="Toggle theme">
	{#if $theme === 'light'}
		<MoonIcon />
	{:else}
		<SunIcon />
	{/if}
</button>
