<script lang="ts">
	export let onBack: () => void;
	const year = new Date().getFullYear();
</script>

<div
	class="mt-[72px] pt-[22px] border-t border-eb-rule flex justify-between text-[14px] text-eb-ink-faint italic"
>
	<button
		class="lnk appearance-none bg-transparent border-none p-0 cursor-pointer text-inherit"
		style="font: inherit;"
		on:click={onBack}
	>
		← back to all texts
	</button>
	<span>Andres · {year}</span>
</div>
