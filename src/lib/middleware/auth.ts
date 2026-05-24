import type { RequestEvent } from '@sveltejs/kit';
import { error } from '@sveltejs/kit';

/**
 * Validate session cookie (stubbed for now)
 *
 * In future auth spec, this will:
 * - Extract session cookie
 * - Validate with Lucia
 * - Attach user to event.locals
 *
 * For now: accepts any request in development
 *
 * @param event - SvelteKit request event
 * @throws 401 if no session, 403 if invalid session
 */
export async function validateSession(event: RequestEvent): Promise<void> {
  // TODO: Implement full Lucia session validation in auth spec
  // For now, stub accepts all requests in development

  const sessionCookie = event.cookies.get('session');

  if (!sessionCookie) {
    throw error(401, { message: 'Authentication required' });
  }

  // Stub: In production, validate with Lucia here
  // For testing, accept any non-empty session cookie

  // Attach stub user to locals
  event.locals.user = {
    id: 'stub-user-id',
    username: 'admin'
  };
}

/**
 * Validate API key from Authorization header
 *
 * @param event - SvelteKit request event
 * @throws 401 if no key, 403 if invalid key
 */
export async function validateApiKey(event: RequestEvent): Promise<void> {
  const authHeader = event.request.headers.get('Authorization');

  if (!authHeader) {
    throw error(401, { message: 'API key required' });
  }

  const [scheme, key] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !key) {
    throw error(401, { message: 'Invalid authorization format. Use: Bearer <key>' });
  }

  const expectedKey = process.env.API_KEY;

  if (!expectedKey) {
    throw error(500, { message: 'API key not configured on server' });
  }

  if (key !== expectedKey) {
    throw error(403, { message: 'Invalid API key' });
  }
}

/**
 * Type augmentation for SvelteKit locals
 */
declare global {
  namespace App {
    interface Locals {
      user?: {
        id: string;
        username: string;
      };
    }
  }
}
