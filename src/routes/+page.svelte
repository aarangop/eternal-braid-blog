<script lang="ts">
  import { goto } from '$app/navigation';
  import Sidebar from '$lib/components/layout/Sidebar.svelte';
  import PostCard from '$lib/components/post/PostCard.svelte';
  import PostListItem from '$lib/components/post/PostListItem.svelte';
  import BraidMark from '$lib/components/svg/BraidMark.svelte';
  import Eyebrow from '$lib/components/ui/Eyebrow.svelte';
  import type { PageData } from './$types';

  export let data: PageData;

  const INTRO_TEXT = 'How did matter become self-aware?';

  $: pinned = data.pinned || [];
  $: recent = data.recent || [];

  function navigateToPost(slug: string): void {
    goto(`/blog/${slug}`);
  }
</script>

<div class="w-full h-full overflow-y-auto relative">
  <div class="landing-grid">
    <!-- LEFT MARGIN — wordmark stack -->
    <Sidebar />

    <!-- MAIN COLUMN -->
    <main class="min-w-0 flex flex-col min-h-full">
      <!-- Intro -->
      <p
        class="font-serif text-[30px] leading-[1.36] tracking-[-0.2px] mb-[64px] [text-wrap:pretty]"
      >
        {INTRO_TEXT}
      </p>

      <!-- Pinned — full-width -->
      <section>
        <div class="mb-[22px]">
          <Eyebrow>Pinned</Eyebrow>
        </div>
        <div class="flex flex-col">
          {#each pinned as post, i}
            <PostCard {post} index={i} onclick={() => navigateToPost(post.slug)} />
          {/each}
        </div>
      </section>

      <!-- Recent — dates in left margin, titles to the right -->
      <section class="mt-[72px]">
        <div class="mb-[22px]">
          <Eyebrow>Recent</Eyebrow>
        </div>
        <div class="flex flex-col gap-0">
          {#each recent as post}
            <PostListItem {post} onclick={() => navigateToPost(post.slug)} />
          {/each}
        </div>
      </section>
    </main>

    <!-- right gutter spacer for visual symmetry -->
    <div></div>
  </div>
  <!-- Footer ornament — outside the grid, fixed to viewport bottom-center -->
  <div
    class="fixed bottom-8 left-0 right-0 flex justify-center text-eb-mark opacity-55 pointer-events-none"
  >
    <BraidMark width={60} height={10} period={18} strokeWidth={0.9} />
  </div>
</div>

<style>
  .landing-grid {
    display: grid;
    grid-template-columns: 260px minmax(0, 640px) 60px;
    gap: 56px;
    padding: 60px 64px 96px;
    max-width: 1080px;
    margin: 0 auto;
    align-items: start;
  }

  @media (max-width: 1024px) {
    .landing-grid {
      grid-template-columns: 1fr;
      gap: 48px;
      padding: 40px 32px 64px;
    }
  }

  @media (max-width: 640px) {
    .landing-grid {
      padding: 32px 24px 48px;
      gap: 32px;
    }
  }
</style>
