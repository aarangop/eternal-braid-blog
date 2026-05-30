/**
 * Post page server load function
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Fetches post metadata and markdown content, renders to HTML
 */

import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getPost, getPostContent } from '$lib/api/client';
import { postResponseToPost } from '$lib/adapters/post';
import { renderMarkdown } from '$lib/utils/markdown';

export const load: PageServerLoad = async (event) => {
  const { params } = event;
  const fetchFn = event?.fetch;
  try {
    // Fetch post metadata and content in parallel
    const [postResponse, markdown] = await Promise.all([
      fetchFn ? getPost(params.slug, fetchFn) : getPost(params.slug),
      fetchFn ? getPostContent(params.slug, fetchFn) : getPostContent(params.slug)
    ]);

    // Transform to frontend format (with markdown for readTime)
    const post = postResponseToPost(postResponse, markdown);

    // Render markdown to HTML paragraphs
    const body = await renderMarkdown(markdown);

    return {
      post: {
        ...post,
        body
      }
    };
  } catch (err) {
    console.error(`Failed to load post ${params.slug}:`, err);
    throw error(404, 'Post not found');
  }
};
