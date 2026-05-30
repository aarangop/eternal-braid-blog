/**
 * Homepage server load function
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Fetches published posts and separates into pinned/recent
 */

import type { PageServerLoad } from './$types';
import { listPosts } from '$lib/services/posts';
import { postResponseToPost } from '$lib/adapters/post';
import type { Post } from '$lib/types/frontend';

export const load: PageServerLoad = async () => {
  const result = await listPosts({ published: true, limit: 50 });

  if (!result.success) {
    console.error('Failed to load posts:', result.error, result.details);
    return {
      pinned: [] as Post[],
      recent: [] as Post[],
      error: { message: result.error, status: 500 }
    };
  }

  const posts: Post[] = result.data.map((pr) => postResponseToPost(pr));
  const pinned = posts.filter((p) => p.pinned);
  const recent = posts.filter((p) => !p.pinned);

  return { pinned, recent };
};
