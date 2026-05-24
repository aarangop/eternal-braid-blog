import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { validateSession } from '$lib/middleware/auth';
import { updatePost, patchPost, deletePost } from '$lib/services/posts';
import { updatePostSchema, patchPostSchema } from '$lib/schemas/api';

export const PUT: RequestHandler = async (event) => {
  await validateSession(event);

  const body = await event.request.json();
  const validation = updatePostSchema.safeParse(body);

  if (!validation.success) {
    return json(
      { error: 'Invalid request body', details: validation.error.format() },
      { status: 400 }
    );
  }

  const result = await updatePost(event.params.slug, validation.data);

  if (!result.success) {
    const status = result.error === 'Post not found' ? 404 : 500;
    return json(
      { error: result.error, details: result.details },
      { status }
    );
  }

  return json(result.data);
};

export const PATCH: RequestHandler = async (event) => {
  await validateSession(event);

  const body = await event.request.json();
  const validation = patchPostSchema.safeParse(body);

  if (!validation.success) {
    return json(
      { error: 'Invalid request body', details: validation.error.format() },
      { status: 400 }
    );
  }

  const result = await patchPost(event.params.slug, validation.data);

  if (!result.success) {
    const status = result.error === 'Post not found' ? 404 : 500;
    return json(
      { error: result.error, details: result.details },
      { status }
    );
  }

  return json(result.data);
};

export const DELETE: RequestHandler = async (event) => {
  await validateSession(event);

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
