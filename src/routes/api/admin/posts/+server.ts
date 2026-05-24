import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { validateSession } from '$lib/middleware/auth';
import { createPost } from '$lib/services/posts';
import { createPostSchema } from '$lib/schemas/api';

export const POST: RequestHandler = async (event) => {
  await validateSession(event);

  const body = await event.request.json();
  const validation = createPostSchema.safeParse(body);

  if (!validation.success) {
    return json(
      { error: 'Invalid request body', details: validation.error.format() },
      { status: 400 }
    );
  }

  const result = await createPost(validation.data);

  if (!result.success) {
    const status = result.error.includes('already exists') ? 400 : 500;
    return json(
      { error: result.error, details: result.details },
      { status }
    );
  }

  return json(result.data, { status: 201 });
};
