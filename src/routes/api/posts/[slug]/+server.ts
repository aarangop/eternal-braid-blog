import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getPostBySlug } from '$lib/services/posts';

export const GET: RequestHandler = async ({ params }) => {
  const result = await getPostBySlug(params.slug, false);

  if (!result.success) {
    throw error(404, result.error);
  }

  return json(result.data);
};
