<script lang="ts">
	import type { Post } from '$lib/types/frontend';

	export let post: Post;
	export let onclick: (() => void) | undefined = undefined;

	$: dateParts = post.date.split(' ');
	$: shortDate = `${post.short.toUpperCase()} ${dateParts[1].replace(',', '')}`;
</script>

<div
	on:click={onclick}
	on:keydown={(e) => {
		if ((e.key === 'Enter' || e.key === ' ') && onclick) {
			e.preventDefault();
			onclick();
		}
	}}
	role="button"
	tabindex="0"
	class="grid [grid-template-columns:80px_1fr_auto] gap-x-[18px] py-[14px] cursor-pointer items-baseline"
>
	<span class="mono text-[11px] text-eb-ink-faint tracking-[0.06px]">
		{shortDate}
	</span>
	<span class="lnk text-[20px] font-serif">
		{post.title}
	</span>
	<span class="mono text-[11px] text-eb-ink-faint">
		{post.readTime}m
	</span>
</div>
