<script lang="ts">
	import { onMount } from 'svelte';

	export let body: string;

	let container: HTMLDivElement;

	onMount(() => {
		// Apply dropcap class to first paragraph (defined in app.css)
		const firstP = container?.querySelector('p:first-of-type');
		if (firstP) firstP.classList.add('dropcap');
	});
</script>

<div
	bind:this={container}
	class="text-[19px] leading-[1.72] [&>p]:mb-[1.2em] [&>p]:[text-wrap:pretty]"
>
	{@html body}
</div>
