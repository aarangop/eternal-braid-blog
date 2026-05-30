/**
 * Homepage server load function
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Fetches published posts and separates into pinned/recent
 */

import type { PageServerLoad } from './$types';
import { listPosts } from '$lib/api/client';
import { postResponseToPost } from '$lib/adapters/post';
import type { Post } from '$lib/types/frontend';

export const load: PageServerLoad = async (event?) => {
  const fetchFn = event?.fetch;
  try {
    const response = fetchFn
      ? await listPosts({ limit: 50 }, fetchFn)
      : await listPosts({ limit: 50 });

    // Transform each PostResponse to Post
    const posts: Post[] = response.posts.map((pr) => postResponseToPost(pr));

    // Separate pinned and recent
    const pinned = posts.filter((p) => p.pinned);
    const recent = posts.filter((p) => !p.pinned);

    return {
      pinned,
      recent
    };
  } catch (err) {
    console.error('Failed to load posts:', err);

    // Return empty arrays on error
    return {
      pinned: [] as Post[],
      recent: [] as Post[],
      error: {
        message: 'Failed to load posts',
        status: 500
      }
    };
  }
};
