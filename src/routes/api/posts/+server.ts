import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listPosts } from '$lib/services/posts';
import { listPostsQuerySchema } from '$lib/schemas/api';

export const GET: RequestHandler = async ({ url }) => {
  // Parse and validate query parameters
  const queryParams = {
    published: url.searchParams.get('published'),
    tag: url.searchParams.get('tag'),
    limit: url.searchParams.get('limit'),
    offset: url.searchParams.get('offset')
  };

  const validation = listPostsQuerySchema.safeParse(queryParams);

  if (!validation.success) {
    return json(
      { error: 'Invalid query parameters', details: validation.error.format() },
      { status: 400 }
    );
  }

  const { published, tag, limit, offset } = validation.data;

  // Default to published posts for public API
  const publishedFilter = published === 'false' ? false : true;

  const result = await listPosts({
    published: publishedFilter,
    tag,
    limit,
    offset
  });

  if (!result.success) {
    console.error('[GET /api/posts] DB error:', result.error, result.details);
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
