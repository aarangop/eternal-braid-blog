import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { validateApiKey } from '$lib/middleware/auth';
import { getPostBySlug, deletePost } from '$lib/services/posts';

export const GET: RequestHandler = async (event) => {
  await validateApiKey(event);

  const result = await getPostBySlug(event.params.slug, true);

  if (!result.success) {
    throw error(404, result.error);
  }

  return json(result.data);
};

export const DELETE: RequestHandler = async (event) => {
  await validateApiKey(event);

  const result = await deletePost(event.params.slug);

  if (!result.success) {
    const status = result.error === 'Post not found' ? 404 : 500;
    throw error(status, result.error);
  }

  return json({
    success: true,
    message: 'Post deleted successfully'
  });
};
