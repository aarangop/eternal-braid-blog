<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import PostHeader from '$lib/components/layout/PostHeader.svelte';
	import PostFooter from '$lib/components/layout/PostFooter.svelte';
	import PostContent from '$lib/components/post/PostContent.svelte';
	import ThumbButton from '$lib/components/ui/ThumbButton.svelte';
	import BraidMark from '$lib/components/svg/BraidMark.svelte';
	import type { PageData } from './$types';
	import { incrementViews, incrementLikes } from '$lib/api/client';

	export let data: PageData;

	let liked = false;
	let scrollContainer: HTMLDivElement;

	function handleBack(): void {
		goto('/');
	}

	// Reset scroll, check localStorage like state, and track view on mount
	onMount(() => {
		if (scrollContainer) {
			scrollContainer.scrollTop = 0;
		}

		// Check if user already liked this post
		const likeKey = `liked-${data.post.slug}`;
		liked = localStorage.getItem(likeKey) === 'true';

		// Track view (non-blocking)
		incrementViews(data.post.slug).catch((err) => {
			console.error('Failed to track view:', err);
		});
	});

	async function handleLike(): Promise<void> {
		if (liked) return; // Already liked

		try {
			await incrementLikes(data.post.slug);
			liked = true;
			localStorage.setItem(`liked-${data.post.slug}`, 'true');
		} catch (err) {
			console.error('Failed to record like:', err);
		}
	}
</script>

<div
	bind:this={scrollContainer}
	class="w-full h-full overflow-y-auto relative"
>
	<!-- Top bar — back-link left, theme toggle right -->
	<PostHeader onBack={handleBack} />

	<!-- Article column -->
	<article class="max-w-[640px] mx-auto px-[32px] pt-[56px] pb-[96px]">
		<header class="mb-[44px]">
			<h1
				class="font-serif font-medium text-[48px] leading-[1.08] tracking-[-0.4px] mb-4 [text-wrap:pretty]"
			>
				{data.post.title}
			</h1>
			<p
				class="font-serif italic text-[22px] leading-[1.35] text-eb-ink-soft mb-[22px] [text-wrap:pretty]"
			>
				{data.post.dek}
			</p>
			<div
				class="mono text-[12px] text-eb-ink-faint tracking-[0.06px]"
			>
				{data.post.date} &nbsp;·&nbsp; {data.post.readTime} min read
			</div>
		</header>

		<!-- Body -->
		{#if data.post.body}
			<PostContent body={data.post.body} />
		{/if}

		<!-- End-of-essay: thumbs + ornament -->
		<div
			class="mt-[64px] flex flex-col items-center gap-[28px]"
		>
			<ThumbButton bind:on={liked} onclick={handleLike} />
			<div class="text-eb-mark opacity-70">
				<BraidMark width={80} height={12} period={20} strokeWidth={1.0} />
			</div>
		</div>

		<!-- Footer back link -->
		<PostFooter onBack={handleBack} />
	</article>
</div>
