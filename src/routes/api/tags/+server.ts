import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listTags } from '$lib/services/tags';

export const GET: RequestHandler = async () => {
  const result = await listTags(true);

  if (!result.success) {
    return json(
      { error: result.error, details: result.details },
      { status: 500 }
    );
  }

  return json({
    tags: result.data,
    count: result.data.length
  });
};
