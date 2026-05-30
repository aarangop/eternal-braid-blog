/**
 * Post page server load function
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Fetches post metadata and markdown content, renders to HTML
 */

import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getPostBySlug } from '$lib/services/posts';
import { getObject } from '$lib/s3';
import { postResponseToPost } from '$lib/adapters/post';
import { renderMarkdown } from '$lib/utils/markdown';

export const load: PageServerLoad = async ({ params }) => {
  const result = await getPostBySlug(params.slug);

  if (!result.success) {
    throw error(404, 'Post not found');
  }

  const markdown = await getObject(result.data.s3Key).catch((err) => {
    console.error(`S3 fetch failed for ${params.slug}:`, err);
    throw error(500, 'Failed to load post content');
  });

  const post = postResponseToPost(result.data, markdown);
  const body = await renderMarkdown(markdown);

  return { post: { ...post, body } };
};
