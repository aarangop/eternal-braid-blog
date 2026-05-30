/**
 * Admin API endpoint tests
 * Contract: specifications/03_api_layer/contract.md
 * Contract: specifications/08_pinned_posts/contract.md §7.3
 *
 * These tests validate the admin API endpoints that require
 * session authentication.
 */

import { describe, test, expect, afterEach } from 'vitest';
import { db, posts, postStats } from '$lib/db';
import { eq } from 'drizzle-orm';
import { POST as createPostHandler } from '../../../src/routes/api/admin/posts/+server.js';
import { PUT as updatePostHandler, PATCH as patchPostHandler, DELETE as deletePostHandler } from '../../../src/routes/api/admin/posts/[slug]/+server.js';

describe('Admin API Endpoint Tests', () => {
  const createdPostIds: string[] = [];

  // Helper to create mock request event with session
  function createMockEvent(options: {
    url?: string;
    params?: Record<string, string>;
    body?: any;
    hasSession?: boolean;
  }) {
    const url = new URL(options.url || 'http://localhost/api/admin/posts');
    return {
      url,
      params: options.params || {},
      request: {
        json: async () => options.body
      },
      cookies: {
        get: (name: string) => options.hasSession !== false && name === 'session' ? 'test-session' : null
      },
      locals: {}
    } as any;
  }

  afterEach(async () => {
    for (const postId of createdPostIds) {
      await db.delete(posts).where(eq(posts.id, postId)).catch(() => {});
    }
    createdPostIds.length = 0;
  });

  describe('POST /api/admin/posts', () => {
    test('requires auth', async () => {
      // Contract: POST without session cookie returns 401
      const event = createMockEvent({
        hasSession: false,
        body: {
          slug: 'test',
          title: 'Test'
        }
      });

      await expect(createPostHandler(event)).rejects.toMatchObject({
        status: 401
      });
    });

    test('creates post', async () => {
      // Contract: POST with valid post data and session
      const event = createMockEvent({
        hasSession: true,
        body: {
          slug: 'admin-created',
          title: 'Admin Created',
          description: 'Created via admin',
          published: false,
          tags: ['admin', 'test']
        }
      });

      const response = await createPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.slug).toBe('admin-created');
      expect(data.title).toBe('Admin Created');
      expect(data.published).toBe(false);
      expect(data.tags.length).toBe(2);

      createdPostIds.push(data.id);

      // Verify exists in database
      const [dbPost] = await db.select().from(posts).where(eq(posts.slug, 'admin-created'));
      expect(dbPost).toBeDefined();
    });

    test('validates request body', async () => {
      // Contract: POST with invalid slug format returns 400
      const event = createMockEvent({
        hasSession: true,
        body: {
          slug: 'Invalid Slug',
          title: 'Test'
        }
      });

      const response = await createPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBeDefined();
    });

    test('rejects duplicate slug', async () => {
      // Contract: POST with existing slug returns 400
      const [existing] = await db.insert(posts).values({
        slug: 'duplicate-admin',
        title: 'Existing',
        s3Key: 'posts/duplicate-admin.md',
        pinned: false // Contract: §7.3 — all inserts include pinned
      }).returning();
      createdPostIds.push(existing.id);

      const event = createMockEvent({
        hasSession: true,
        body: {
          slug: 'duplicate-admin',
          title: 'Duplicate'
        }
      });

      const response = await createPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('already exists');
    });

    test('creates post with pinned: true', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §7.3
      // POST with pinned: true must create a pinned post
      // Request body: { slug, title, published: false, pinned: true, tags: [] }
      // Assert: response status 201, data.pinned === true
      const event = createMockEvent({
        hasSession: true,
        body: {
          slug: 'admin-pinned-post',
          title: 'Admin Pinned Post',
          published: false,
          pinned: true,
          tags: []
        }
      });

      const response = await createPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.pinned).toBe(true);

      createdPostIds.push(data.id);
    });

    test('creates post with pinned defaulting to false', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §7.3
      // POST body omitting pinned must default to pinned: false
      const event = createMockEvent({
        hasSession: true,
        body: {
          slug: 'admin-default-pinned',
          title: 'Admin Default Pinned',
          published: false,
          tags: []
          // pinned intentionally omitted
        }
      });

      const response = await createPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.pinned).toBe(false);

      createdPostIds.push(data.id);
    });
  });

  describe('PUT /api/admin/posts/[slug]', () => {
    test('requires auth', async () => {
      // Contract: PUT without session cookie returns 401
      const event = createMockEvent({
        hasSession: false,
        params: { slug: 'test' },
        body: {
          title: 'Updated',
          published: true,
          tags: []
        }
      });

      await expect(updatePostHandler(event)).rejects.toMatchObject({
        status: 401
      });
    });

    test('updates post', async () => {
      // Contract: PUT with updated data
      const [existing] = await db.insert(posts).values({
        slug: 'update-test',
        title: 'Original',
        s3Key: 'posts/update-test.md',
        published: false,
        pinned: false // Contract: §7.3
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const event = createMockEvent({
        hasSession: true,
        params: { slug: 'update-test' },
        body: {
          title: 'Updated Title',
          description: 'Updated desc',
          published: true,
          tags: ['updated']
        }
      });

      const response = await updatePostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.title).toBe('Updated Title');
      expect(data.description).toBe('Updated desc');
      expect(data.published).toBe(true);

      // Verify database updated
      const [dbPost] = await db.select().from(posts).where(eq(posts.slug, 'update-test'));
      expect(dbPost.title).toBe('Updated Title');
    });

    test('returns 404 for non-existent', async () => {
      // Contract: PUT to non-existent slug returns 404
      const event = createMockEvent({
        hasSession: true,
        params: { slug: 'does-not-exist' },
        body: {
          title: 'Updated',
          published: true,
          tags: []
        }
      });

      const response = await updatePostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(404);
    });

    test('validates request body', async () => {
      // Contract: PUT with invalid data returns 400
      const [existing] = await db.insert(posts).values({
        slug: 'validate-update',
        title: 'Original',
        s3Key: 'posts/validate-update.md',
        pinned: false // Contract: §7.3
      }).returning();
      createdPostIds.push(existing.id);

      const event = createMockEvent({
        hasSession: true,
        params: { slug: 'validate-update' },
        body: {
          // Missing required fields for PUT
          title: 'Updated'
        }
      });

      const response = await updatePostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBeDefined();
    });

    test('updates pinned flag via PUT', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §7.3
      // Create a post with pinned: false
      // PUT with body { title, published, pinned: true, tags: [] }
      // Assert response data.pinned === true
      const [existing] = await db.insert(posts).values({
        slug: 'put-pinned-test',
        title: 'Put Pinned Test',
        s3Key: 'posts/put-pinned-test.md',
        published: false,
        pinned: false
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const event = createMockEvent({
        hasSession: true,
        params: { slug: 'put-pinned-test' },
        body: {
          title: 'Put Pinned Test',
          published: false,
          pinned: true,
          tags: []
        }
      });

      const response = await updatePostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.pinned).toBe(true);
    });
  });

  describe('PATCH /api/admin/posts/[slug]', () => {
    test('requires auth', async () => {
      // Contract: PATCH without session cookie returns 401
      const event = createMockEvent({
        hasSession: false,
        params: { slug: 'test' },
        body: {
          published: true
        }
      });

      await expect(patchPostHandler(event)).rejects.toMatchObject({
        status: 401
      });
    });

    test('partially updates post', async () => {
      // Contract: PATCH with only published field
      const [existing] = await db.insert(posts).values({
        slug: 'patch-test',
        title: 'Original Title',
        description: 'Original desc',
        s3Key: 'posts/patch-test.md',
        published: false,
        pinned: false // Contract: §7.3
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const event = createMockEvent({
        hasSession: true,
        params: { slug: 'patch-test' },
        body: {
          published: true
        }
      });

      const response = await patchPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.published).toBe(true);
      expect(data.title).toBe('Original Title'); // unchanged
      expect(data.description).toBe('Original desc'); // unchanged
    });

    test('validates at least one field', async () => {
      // Contract: PATCH with empty object returns 400
      const [existing] = await db.insert(posts).values({
        slug: 'patch-empty',
        title: 'Title',
        s3Key: 'posts/patch-empty.md',
        pinned: false // Contract: §7.3
      }).returning();
      createdPostIds.push(existing.id);

      const event = createMockEvent({
        hasSession: true,
        params: { slug: 'patch-empty' },
        body: {}
      });

      const response = await patchPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBeDefined();
    });

    test('returns 404 for non-existent', async () => {
      // Contract: PATCH to non-existent slug returns 404
      const event = createMockEvent({
        hasSession: true,
        params: { slug: 'does-not-exist' },
        body: {
          published: true
        }
      });

      const response = await patchPostHandler(event);

      expect(response.status).toBe(404);
    });

    test('updates pinned flag via PATCH', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §7.3
      // Create a post with pinned: false
      // PATCH with body { pinned: true }
      // Assert response data.pinned === true
      const [existing] = await db.insert(posts).values({
        slug: 'patch-pinned-test',
        title: 'Patch Pinned Test',
        s3Key: 'posts/patch-pinned-test.md',
        published: false,
        pinned: false
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const event = createMockEvent({
        hasSession: true,
        params: { slug: 'patch-pinned-test' },
        body: {
          pinned: true
        }
      });

      const response = await patchPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.pinned).toBe(true);
    });

    test('leaves pinned unchanged when not provided in PATCH', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §7.3
      // Create a post with pinned: true
      // PATCH with body { title: 'New Title' } (no pinned field)
      // Assert response data.pinned === true (unchanged)
      const [existing] = await db.insert(posts).values({
        slug: 'patch-pinned-preserve',
        title: 'Original Title',
        s3Key: 'posts/patch-pinned-preserve.md',
        published: false,
        pinned: true
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const event = createMockEvent({
        hasSession: true,
        params: { slug: 'patch-pinned-preserve' },
        body: {
          title: 'New Title'
          // pinned intentionally absent — must remain true
        }
      });

      const response = await patchPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.pinned).toBe(true);
    });
  });

  describe('DELETE /api/admin/posts/[slug]', () => {
    test('requires auth', async () => {
      // Contract: DELETE without session cookie returns 401
      const event = createMockEvent({
        hasSession: false,
        params: { slug: 'test' }
      });

      await expect(deletePostHandler(event)).rejects.toMatchObject({
        status: 401
      });
    });

    test('deletes post', async () => {
      // Contract: DELETE to existing post
      const [existing] = await db.insert(posts).values({
        slug: 'delete-test',
        title: 'Delete Test',
        s3Key: 'posts/delete-test.md',
        pinned: false // Contract: §7.3
      }).returning();
      await db.insert(postStats).values({ postId: existing.id });

      const event = createMockEvent({
        hasSession: true,
        params: { slug: 'delete-test' }
      });

      const response = await deletePostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      // Verify post no longer in database
      const result = await db.select().from(posts).where(eq(posts.id, existing.id));
      expect(result.length).toBe(0);
    });

    test('returns 404 for non-existent', async () => {
      // Contract: DELETE to non-existent slug returns 404
      const event = createMockEvent({
        hasSession: true,
        params: { slug: 'does-not-exist' }
      });

      await expect(deletePostHandler(event)).rejects.toMatchObject({
        status: 404
      });
    });
  });
});
