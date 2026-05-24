import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listPosts } from '$lib/services/posts';

export const GET: RequestHandler = async ({ params }) => {
  const result = await listPosts({
    published: true,
    tag: params.tag
  });

  if (!result.success) {
    return json(
      { error: result.error, details: result.details },
      { status: 500 }
    );
  }

  return json({
    posts: result.data,
    count: result.data.length
  });
};
