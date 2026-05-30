/**
 * GET /api/posts/[slug]/content
 * Serves raw markdown content from S3 for a published post
 * Contract: specifications/04_frontend_backend_integration/contract.md
 */

import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getPostBySlug } from '$lib/services/posts';
import { getObject } from '$lib/s3';

export const GET: RequestHandler = async ({ params }) => {
  // Get post metadata to verify it's published and get s3Key
  const result = await getPostBySlug(params.slug, false);

  if (!result.success) {
    throw error(404, 'Post not found');
  }

  const post = result.data;

  try {
    // Fetch markdown from S3
    const markdown = await getObject(post.s3Key);

    return new Response(markdown, {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Cache-Control': 'public, max-age=3600' // Cache for 1 hour
      }
    });
  } catch (err) {
    console.error(`Failed to fetch S3 object ${post.s3Key}:`, err);
    throw error(404, 'Post content not found');
  }
};
