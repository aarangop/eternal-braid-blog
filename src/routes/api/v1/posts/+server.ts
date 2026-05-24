import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { validateApiKey } from '$lib/middleware/auth';
import { listPosts, upsertPost } from '$lib/services/posts';
import { listPostsQuerySchema, createPostSchema } from '$lib/schemas/api';

export const GET: RequestHandler = async (event) => {
  await validateApiKey(event);

  const queryParams = {
    published: event.url.searchParams.get('published'),
    tag: event.url.searchParams.get('tag'),
    limit: event.url.searchParams.get('limit'),
    offset: event.url.searchParams.get('offset')
  };

  const validation = listPostsQuerySchema.safeParse(queryParams);

  if (!validation.success) {
    return json(
      { error: 'Invalid query parameters', details: validation.error.format() },
      { status: 400 }
    );
  }

  const { published, tag, limit, offset } = validation.data;

  // For MCP endpoint, allow both published and unpublished unless specified
  const publishedFilter = published === 'true' ? true : published === 'false' ? false : undefined;

  const result = await listPosts({
    published: publishedFilter,
    tag,
    limit,
    offset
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

export const POST: RequestHandler = async (event) => {
  await validateApiKey(event);

  const body = await event.request.json();
  const validation = createPostSchema.safeParse(body);

  if (!validation.success) {
    return json(
      { error: 'Invalid request body', details: validation.error.format() },
      { status: 400 }
    );
  }

  const result = await upsertPost(validation.data);

  if (!result.success) {
    return json(
      { error: result.error, details: result.details },
      { status: 500 }
    );
  }

  // Return 201 for new posts, 200 for updates (service doesn't distinguish yet)
  return json(result.data, { status: 201 });
};
