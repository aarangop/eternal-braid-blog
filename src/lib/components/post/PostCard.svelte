<script lang="ts">
	import type { Post } from '$lib/types/frontend';

	export let post: Post;
	export let index: number;
	export let onclick: (() => void) | undefined = undefined;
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
	class="cursor-pointer grid [grid-template-columns:36px_1fr] gap-x-[16px] py-[22px] border-b border-eb-rule"
	class:border-t={index === 0}
>
	<span
		class="mono text-[12px] text-eb-accent tracking-[0.06px] pt-[6px]"
	>
		{String(index + 1).padStart(2, '0')}
	</span>
	<div>
		<h3
			class="lnk inline-block font-serif font-medium text-[28px] leading-[1.15] mb-[6px] tracking-[-0.2px]"
		>
			{post.title}
		</h3>
		<p
			class="font-serif italic text-[17px] text-eb-ink-soft mb-2 leading-[1.4]"
		>
			{post.dek}
		</p>
		<span
			class="mono text-[11px] text-eb-ink-faint tracking-[0.06px]"
		>
			{post.date.toUpperCase()} &nbsp;·&nbsp; {post.readTime} MIN
		</span>
	</div>
</div>
