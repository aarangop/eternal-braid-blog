<script lang="ts">
	import BraidMark from '../svg/BraidMark.svelte';
	import ThemeToggle from '../ui/ThemeToggle.svelte';

	export let onBack: () => void;
</script>

<div
	class="sticky top-0 z-[5] flex justify-between items-center px-[48px] py-[24px] bg-[linear-gradient(var(--eb-bg)_70%,transparent)]"
>
	<button
		on:click={onBack}
		class="lnk appearance-none bg-transparent border-none p-0 cursor-pointer text-eb-ink-soft inline-flex items-center gap-[10px] text-[15px] italic"
		style="font: inherit;"
	>
		<BraidMark width={32} height={10} period={16} strokeWidth={0.9} stroke="var(--eb-mark)" />
		Eternal Braid
	</button>
	<ThemeToggle />
</div>
