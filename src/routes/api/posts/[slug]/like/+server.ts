import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { incrementLikes } from '$lib/services/stats';

export const POST: RequestHandler = async ({ params }) => {
  const result = await incrementLikes(params.slug);

  if (!result.success) {
    throw error(404, result.error);
  }

  return json(result.data);
};
