/**
 * API client for frontend-backend communication
 * Contract: specifications/04_frontend_backend_integration/contract.md
 */

import type { PostResponse, PostsListResponse } from '$lib/schemas/api';

/**
 * Base URL for API requests
 * Uses relative URLs in production (same origin)
 */
const API_BASE = '/api';

/**
 * Fetch wrapper with error handling
 */
async function fetchAPI<T>(
  url: string,
  options?: RequestInit,
  customFetch: typeof fetch = fetch
): Promise<T> {
  const response = await customFetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers
    }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      error: response.statusText
    }));
    throw new Error((error as { error?: string }).error || `HTTP ${response.status}`);
  }

  return response.json() as Promise<T>;
}

/**
 * List published posts
 *
 * @param params - Query parameters
 * @returns Posts list response
 */
export async function listPosts(
  params?: { tag?: string; limit?: number; offset?: number },
  customFetch: typeof fetch = fetch
): Promise<PostsListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.tag) searchParams.set('tag', params.tag);
  if (params?.limit) searchParams.set('limit', params.limit.toString());
  if (params?.offset) searchParams.set('offset', params.offset.toString());

  const url = `${API_BASE}/posts?${searchParams.toString()}`;
  return fetchAPI<PostsListResponse>(url, undefined, customFetch);
}

/**
 * Get single post by slug
 *
 * @param slug - Post slug
 * @returns Post response
 */
export async function getPost(
  slug: string,
  customFetch: typeof fetch = fetch
): Promise<PostResponse> {
  return fetchAPI<PostResponse>(`${API_BASE}/posts/${slug}`, undefined, customFetch);
}

/**
 * Fetch markdown content for a post
 *
 * @param slug - Post slug
 * @returns Raw markdown content
 */
export async function getPostContent(
  slug: string,
  customFetch: typeof fetch = fetch
): Promise<string> {
  const response = await customFetch(`${API_BASE}/posts/${slug}/content`);

  if (!response.ok) {
    throw new Error(`Failed to fetch content: ${response.statusText}`);
  }

  return response.text();
}

/**
 * Increment view count for a post
 *
 * @param slug - Post slug
 */
export async function incrementViews(slug: string): Promise<void> {
  await fetchAPI(`${API_BASE}/posts/${slug}/view`, {
    method: 'POST'
  });
}

/**
 * Increment like count for a post
 *
 * @param slug - Post slug
 */
export async function incrementLikes(slug: string): Promise<void> {
  await fetchAPI(`${API_BASE}/posts/${slug}/like`, {
    method: 'POST'
  });
}
