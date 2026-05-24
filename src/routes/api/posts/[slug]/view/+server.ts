import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { incrementViews } from '$lib/services/stats';

export const POST: RequestHandler = async ({ params }) => {
  const result = await incrementViews(params.slug);

  if (!result.success) {
    throw error(404, result.error);
  }

  return json(result.data);
};
