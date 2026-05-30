<script lang="ts">
	import BraidMark from '../svg/BraidMark.svelte';

	export let size: number = 16;
	export let gap: number = 10;
	export let italic: boolean = true;
	export let weight: number = 500;
</script>

<span class="inline-flex items-center" style="gap: {gap}px;">
	<BraidMark width={size * 2.6} height={size * 0.85} period={size * 1.4} strokeWidth={size * 0.06} />
	<span
		class="tracking-[0.2px]"
		style="font-family: 'EB Garamond', serif; font-style: {italic ? 'italic' : 'normal'}; font-weight: {weight}; font-size: {size}px;"
	>
		Eternal Braid
	</span>
</span>
