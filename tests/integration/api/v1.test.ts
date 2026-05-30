/**
 * MCP/API key endpoint tests
 * Contract: specifications/03_api_layer/contract.md
 * Contract: specifications/08_pinned_posts/contract.md §7.4
 *
 * These tests validate the /api/v1/* endpoints that require
 * API key authentication for programmatic access.
 */

import { describe, test, expect, afterEach, beforeEach } from 'vitest';
import { db, posts, postStats } from '$lib/db';
import { eq } from 'drizzle-orm';
import { GET as getPostsV1Handler, POST as upsertPostV1Handler } from '../../../src/routes/api/v1/posts/+server.js';
import { GET as getPostV1Handler, DELETE as deletePostV1Handler } from '../../../src/routes/api/v1/posts/[slug]/+server.js';

describe('MCP/API Key Endpoint Tests', () => {
  const createdPostIds: string[] = [];
  const originalApiKey = process.env.API_KEY;

  beforeEach(() => {
    process.env.API_KEY = 'test-api-key-12345';
  });

  afterEach(async () => {
    for (const postId of createdPostIds) {
      await db.delete(posts).where(eq(posts.id, postId)).catch(() => {});
    }
    createdPostIds.length = 0;
    process.env.API_KEY = originalApiKey;
  });

  // Helper to create mock request event with API key
  function createMockEvent(options: {
    url?: string;
    params?: Record<string, string>;
    body?: any;
    apiKey?: string | null;
  }) {
    const url = new URL(options.url || 'http://localhost/api/v1/posts');
    const authHeader = options.apiKey === null ? null : `Bearer ${options.apiKey || 'test-api-key-12345'}`;
    return {
      url,
      params: options.params || {},
      request: {
        json: async () => options.body,
        headers: {
          get: (name: string) => name === 'Authorization' ? authHeader : null
        }
      }
    } as any;
  }

  describe('GET /api/v1/posts', () => {
    test('requires API key', async () => {
      // Contract: GET without Authorization header returns 401
      const event = createMockEvent({ apiKey: null });

      await expect(getPostsV1Handler(event)).rejects.toMatchObject({
        status: 401
      });
    });

    test('rejects invalid API key', async () => {
      // Contract: GET with wrong API key returns 403
      const event = createMockEvent({ apiKey: 'wrong-key' });

      await expect(getPostsV1Handler(event)).rejects.toMatchObject({
        status: 403
      });
    });

    test('returns all posts including drafts', async () => {
      // Contract: GET with valid API key, no published filter
      const [published] = await db.insert(posts).values({
        slug: 'v1-published',
        title: 'V1 Published',
        s3Key: 'posts/v1-published.md',
        published: true
      }).returning();
      createdPostIds.push(published.id);
      await db.insert(postStats).values({ postId: published.id });

      const [unpublished] = await db.insert(posts).values({
        slug: 'v1-unpublished',
        title: 'V1 Unpublished',
        s3Key: 'posts/v1-unpublished.md',
        published: false
      }).returning();
      createdPostIds.push(unpublished.id);
      await db.insert(postStats).values({ postId: unpublished.id });

      const event = createMockEvent({ url: 'http://localhost/api/v1/posts' });
      const response = await getPostsV1Handler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      const slugs = data.posts.map((p: any) => p.slug);
      expect(slugs).toContain('v1-published');
      expect(slugs).toContain('v1-unpublished');
    });

    test('can filter by published', async () => {
      // Contract: GET /api/v1/posts?published=true
      const [published] = await db.insert(posts).values({
        slug: 'v1-filter-published',
        title: 'V1 Filter Published',
        s3Key: 'posts/v1-filter-published.md',
        published: true
      }).returning();
      createdPostIds.push(published.id);
      await db.insert(postStats).values({ postId: published.id });

      const [unpublished] = await db.insert(posts).values({
        slug: 'v1-filter-unpublished',
        title: 'V1 Filter Unpublished',
        s3Key: 'posts/v1-filter-unpublished.md',
        published: false
      }).returning();
      createdPostIds.push(unpublished.id);
      await db.insert(postStats).values({ postId: unpublished.id });

      const event = createMockEvent({ url: 'http://localhost/api/v1/posts?published=true' });
      const response = await getPostsV1Handler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      const slugs = data.posts.map((p: any) => p.slug);
      expect(slugs).toContain('v1-filter-published');
      expect(slugs).not.toContain('v1-filter-unpublished');
    });

    test('validates query parameters', async () => {
      // Contract: Invalid query params return 400
      const event = createMockEvent({ url: 'http://localhost/api/v1/posts?limit=999' });
      const response = await getPostsV1Handler(event);

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/v1/posts', () => {
    test('requires API key', async () => {
      // Contract: POST without Authorization header returns 401
      const event = createMockEvent({
        apiKey: null,
        body: {
          slug: 'test',
          title: 'Test'
        }
      });

      await expect(upsertPostV1Handler(event)).rejects.toMatchObject({
        status: 401
      });
    });

    test('creates new post', async () => {
      // Contract: POST with new post data
      const event = createMockEvent({
        body: {
          slug: 'v1-new-post',
          title: 'V1 New Post',
          description: 'Created via v1',
          published: false,
          tags: ['v1', 'api']
        }
      });

      const response = await upsertPostV1Handler(event);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.slug).toBe('v1-new-post');
      expect(data.title).toBe('V1 New Post');

      createdPostIds.push(data.id);

      // Verify in database
      const [dbPost] = await db.select().from(posts).where(eq(posts.slug, 'v1-new-post'));
      expect(dbPost).toBeDefined();
    });

    test('updates existing post', async () => {
      // Contract: POST with existing slug
      const [existing] = await db.insert(posts).values({
        slug: 'v1-upsert-existing',
        title: 'Original Title',
        s3Key: 'posts/v1-upsert-existing.md',
        published: false
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const event = createMockEvent({
        body: {
          slug: 'v1-upsert-existing',
          title: 'Updated Title',
          description: 'Updated via upsert',
          published: true,
          tags: ['updated']
        }
      });

      const response = await upsertPostV1Handler(event);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.id).toBe(existing.id);
      expect(data.title).toBe('Updated Title');
      expect(data.published).toBe(true);

      // Verify not duplicated
      const allPosts = await db.select().from(posts).where(eq(posts.slug, 'v1-upsert-existing'));
      expect(allPosts.length).toBe(1);
    });

    test('validates request body', async () => {
      // Contract: POST with invalid data returns 400
      const event = createMockEvent({
        body: {
          slug: 'Invalid Slug',
          title: 'Test'
        }
      });

      const response = await upsertPostV1Handler(event);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBeDefined();
    });

    test('upsert creates post with pinned: true', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §7.4
      // POST /api/v1/posts with pinned: true must store and return pinned: true
      const event = createMockEvent({
        body: {
          slug: 'v1-pinned-post',
          title: 'V1 Pinned Post',
          description: 'Created pinned via v1',
          published: false,
          pinned: true,
          tags: []
        }
      });

      const response = await upsertPostV1Handler(event);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.pinned).toBe(true);

      createdPostIds.push(data.id);
    });

    test('upsert defaults pinned to false when omitted', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §7.4
      // POST /api/v1/posts body omitting pinned must produce pinned: false in response
      const event = createMockEvent({
        body: {
          slug: 'v1-default-pinned',
          title: 'V1 Default Pinned',
          published: false,
          tags: []
          // pinned intentionally omitted
        }
      });

      const response = await upsertPostV1Handler(event);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.pinned).toBe(false);

      createdPostIds.push(data.id);
    });
  });

  describe('GET /api/v1/posts/[slug]', () => {
    test('requires API key', async () => {
      // Contract: GET without Authorization header returns 401
      const event = createMockEvent({
        apiKey: null,
        params: { slug: 'test' }
      });

      await expect(getPostV1Handler(event)).rejects.toMatchObject({
        status: 401
      });
    });

    test('returns unpublished posts', async () => {
      // Contract: GET to unpublished post with API key returns 200
      const [unpublished] = await db.insert(posts).values({
        slug: 'v1-unpublished',
        title: 'V1 Unpublished',
        s3Key: 'posts/v1-unpublished.md',
        published: false
      }).returning();
      createdPostIds.push(unpublished.id);
      await db.insert(postStats).values({ postId: unpublished.id });

      const event = createMockEvent({ params: { slug: 'v1-unpublished' } });
      const response = await getPostV1Handler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.slug).toBe('v1-unpublished');
      expect(data.published).toBe(false);
    });

    test('returns 404 for non-existent', async () => {
      // Contract: GET to non-existent slug returns 404
      const event = createMockEvent({ params: { slug: 'does-not-exist' } });

      await expect(getPostV1Handler(event)).rejects.toMatchObject({
        status: 404
      });
    });
  });

  describe('DELETE /api/v1/posts/[slug]', () => {
    test('requires API key', async () => {
      // Contract: DELETE without Authorization header returns 401
      const event = createMockEvent({
        apiKey: null,
        params: { slug: 'test' }
      });

      await expect(deletePostV1Handler(event)).rejects.toMatchObject({
        status: 401
      });
    });

    test('deletes post', async () => {
      // Contract: DELETE with valid API key
      const [existing] = await db.insert(posts).values({
        slug: 'v1-delete-test',
        title: 'V1 Delete Test',
        s3Key: 'posts/v1-delete-test.md'
      }).returning();
      await db.insert(postStats).values({ postId: existing.id });

      const event = createMockEvent({ params: { slug: 'v1-delete-test' } });
      const response = await deletePostV1Handler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      // Verify deleted from database
      const result = await db.select().from(posts).where(eq(posts.id, existing.id));
      expect(result.length).toBe(0);
    });

    test('returns 404 for non-existent', async () => {
      // Contract: DELETE to non-existent slug returns 404
      const event = createMockEvent({ params: { slug: 'does-not-exist' } });

      await expect(deletePostV1Handler(event)).rejects.toMatchObject({
        status: 404
      });
    });
  });

  describe('API Key Authentication Edge Cases', () => {
    test('handles missing API_KEY environment variable', async () => {
      // Edge case: Server misconfiguration
      delete process.env.API_KEY;

      const event = createMockEvent({ url: 'http://localhost/api/v1/posts' });

      await expect(getPostsV1Handler(event)).rejects.toMatchObject({
        status: 500
      });

      process.env.API_KEY = originalApiKey;
    });

    test('rejects malformed Authorization header', async () => {
      // Edge case: Malformed header format
      const event = createMockEvent({
        url: 'http://localhost/api/v1/posts',
        apiKey: '' // Will create 'Bearer ' header
      });
      event.request.headers.get = (name: string) => name === 'Authorization' ? 'NotBearer key' : null;

      await expect(getPostsV1Handler(event)).rejects.toThrow();
    });
  });
});
