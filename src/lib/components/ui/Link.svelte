<script lang="ts">
	export let href: string | undefined = undefined;
</script>

{#if href}
	<a class="lnk" {href}>
		<slot />
	</a>
{:else}
	<span class="lnk">
		<slot />
	</span>
{/if}
