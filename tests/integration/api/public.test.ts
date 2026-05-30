/**
 * Public API endpoint tests
 * Contract: specifications/03_api_layer/contract.md
 * Contract: specifications/08_pinned_posts/contract.md §7.2
 *
 * These tests validate the public-facing API endpoints that don't
 * require authentication.
 */

import { describe, test, expect, afterEach } from 'vitest';
import { db, posts, postStats, tags, postTags } from '$lib/db';
import { eq } from 'drizzle-orm';
import { GET as getPostsHandler } from '../../../src/routes/api/posts/+server.js';
import { GET as getPostHandler } from '../../../src/routes/api/posts/[slug]/+server.js';
import { POST as viewPostHandler } from '../../../src/routes/api/posts/[slug]/view/+server.js';
import { POST as likePostHandler } from '../../../src/routes/api/posts/[slug]/like/+server.js';
import { GET as getTagsHandler } from '../../../src/routes/api/tags/+server.js';
import { GET as getTagPostsHandler } from '../../../src/routes/api/tags/[tag]/+server.js';

describe('Public API Endpoint Tests', () => {
  const createdPostIds: string[] = [];
  const createdTagIds: string[] = [];

  // Helper to create mock request event
  function createMockEvent(options: {
    url?: string;
    params?: Record<string, string>;
    body?: any;
  }) {
    const url = new URL(options.url || 'http://localhost/api/posts');
    return {
      url,
      params: options.params || {},
      request: {
        json: async () => options.body
      }
    } as any;
  }

  afterEach(async () => {
    for (const postId of createdPostIds) {
      await db.delete(posts).where(eq(posts.id, postId)).catch(() => {});
    }
    for (const tagId of createdTagIds) {
      await db.delete(tags).where(eq(tags.id, tagId)).catch(() => {});
    }
    createdPostIds.length = 0;
    createdTagIds.length = 0;
  });

  describe('GET /api/posts', () => {
    test('returns published posts', async () => {
      // Contract: GET /api/posts
      // Contract: specifications/08_pinned_posts/contract.md §7.2 — pinned field added to insert
      const [published] = await db.insert(posts).values({
        slug: 'public-post',
        title: 'Public Post',
        s3Key: 'posts/public-post.md',
        published: true,
        pinned: false // Contract: §7.2 — all inserts include pinned
      }).returning();
      createdPostIds.push(published.id);
      await db.insert(postStats).values({ postId: published.id });

      const [unpublished] = await db.insert(posts).values({
        slug: 'private-post',
        title: 'Private Post',
        s3Key: 'posts/private-post.md',
        published: false,
        pinned: false // Contract: §7.2 — all inserts include pinned
      }).returning();
      createdPostIds.push(unpublished.id);
      await db.insert(postStats).values({ postId: unpublished.id });

      const event = createMockEvent({ url: 'http://localhost/api/posts' });
      const response = await getPostsHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.posts).toBeDefined();
      expect(Array.isArray(data.posts)).toBe(true);

      const slugs = data.posts.map((p: any) => p.slug);
      expect(slugs).toContain('public-post');
      expect(slugs).not.toContain('private-post');
    });

    test('filters by tag', async () => {
      // Contract: GET /api/posts?tag=typescript
      const [tag] = await db.insert(tags).values({ name: 'typescript' }).returning();
      createdTagIds.push(tag.id);

      const [taggedPost] = await db.insert(posts).values({
        slug: 'tagged-post',
        title: 'Tagged Post',
        s3Key: 'posts/tagged-post.md',
        published: true,
        pinned: false // Contract: §7.2
      }).returning();
      createdPostIds.push(taggedPost.id);
      await db.insert(postStats).values({ postId: taggedPost.id });
      await db.insert(postTags).values({ postId: taggedPost.id, tagId: tag.id });

      const [untaggedPost] = await db.insert(posts).values({
        slug: 'untagged-post',
        title: 'Untagged Post',
        s3Key: 'posts/untagged-post.md',
        published: true,
        pinned: false // Contract: §7.2
      }).returning();
      createdPostIds.push(untaggedPost.id);
      await db.insert(postStats).values({ postId: untaggedPost.id });

      const event = createMockEvent({ url: 'http://localhost/api/posts?tag=typescript' });
      const response = await getPostsHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      const slugs = data.posts.map((p: any) => p.slug);
      expect(slugs).toContain('tagged-post');
      expect(slugs).not.toContain('untagged-post');
    });

    test('respects limit and offset', async () => {
      // Contract: GET /api/posts?limit=5&offset=2
      const event = createMockEvent({ url: 'http://localhost/api/posts?limit=5&offset=2' });
      const response = await getPostsHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.posts.length).toBeLessThanOrEqual(5);
    });

    test('validates query params', async () => {
      // Contract: GET /api/posts?limit=999 should return 400
      const event = createMockEvent({ url: 'http://localhost/api/posts?limit=999' });
      const response = await getPostsHandler(event);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBeDefined();
    });

    test('returns posts with stats and tags', async () => {
      // Contract: Response includes post object with stats and tags
      const [tag] = await db.insert(tags).values({ name: 'test-tag' }).returning();
      createdTagIds.push(tag.id);

      const [post] = await db.insert(posts).values({
        slug: 'complete-post',
        title: 'Complete Post',
        s3Key: 'posts/complete-post.md',
        published: true,
        pinned: false // Contract: §7.2
      }).returning();
      createdPostIds.push(post.id);
      await db.insert(postStats).values({
        postId: post.id,
        views: 42,
        likes: 7
      });
      await db.insert(postTags).values({ postId: post.id, tagId: tag.id });

      const event = createMockEvent({ url: 'http://localhost/api/posts' });
      const response = await getPostsHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      const completePost = data.posts.find((p: any) => p.slug === 'complete-post');
      expect(completePost).toBeDefined();
      expect(completePost.stats).toBeDefined();
      expect(completePost.stats.views).toBe(42);
      expect(completePost.stats.likes).toBe(7);
      expect(completePost.tags).toBeDefined();
      expect(completePost.tags.length).toBe(1);
    });

    test('includes pinned field in list response', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §7.2
      // GET /api/posts response objects must include pinned: boolean
      // Insert one pinned post and one unpinned post, assert both carry the field
      const [pinnedPost] = await db.insert(posts).values({
        slug: 'list-pinned-post',
        title: 'List Pinned Post',
        s3Key: 'posts/list-pinned-post.md',
        published: true,
        pinned: true
      }).returning();
      createdPostIds.push(pinnedPost.id);
      await db.insert(postStats).values({ postId: pinnedPost.id });

      const [unpinnedPost] = await db.insert(posts).values({
        slug: 'list-unpinned-post',
        title: 'List Unpinned Post',
        s3Key: 'posts/list-unpinned-post.md',
        published: true,
        pinned: false
      }).returning();
      createdPostIds.push(unpinnedPost.id);
      await db.insert(postStats).values({ postId: unpinnedPost.id });

      const event = createMockEvent({ url: 'http://localhost/api/posts' });
      const response = await getPostsHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);

      const found_pinned = data.posts.find((p: any) => p.slug === 'list-pinned-post');
      const found_unpinned = data.posts.find((p: any) => p.slug === 'list-unpinned-post');

      expect(found_pinned).toBeDefined();
      expect(found_unpinned).toBeDefined();
      expect(found_pinned.pinned).toBe(true);
      expect(found_unpinned.pinned).toBe(false);
    });
  });

  describe('GET /api/posts/[slug]', () => {
    test('returns published post', async () => {
      // Contract: GET /api/posts/test-post
      const [post] = await db.insert(posts).values({
        slug: 'test-post',
        title: 'Test Post',
        s3Key: 'posts/test-post.md',
        published: true,
        pinned: false // Contract: §7.2
      }).returning();
      createdPostIds.push(post.id);
      await db.insert(postStats).values({ postId: post.id });

      const event = createMockEvent({ params: { slug: 'test-post' } });
      const response = await getPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.slug).toBe('test-post');
      expect(data.title).toBe('Test Post');
      expect(data.stats).toBeDefined();
      expect(data.tags).toBeDefined();
    });

    test('returns 404 for unpublished', async () => {
      // Contract: GET /api/posts/draft-post returns 404
      const [post] = await db.insert(posts).values({
        slug: 'draft-post',
        title: 'Draft Post',
        s3Key: 'posts/draft-post.md',
        published: false,
        pinned: false // Contract: §7.2
      }).returning();
      createdPostIds.push(post.id);
      await db.insert(postStats).values({ postId: post.id });

      const event = createMockEvent({ params: { slug: 'draft-post' } });

      await expect(getPostHandler(event)).rejects.toMatchObject({
        status: 404
      });
    });

    test('returns 404 for non-existent', async () => {
      // Contract: GET /api/posts/does-not-exist returns 404
      const event = createMockEvent({ params: { slug: 'does-not-exist' } });

      await expect(getPostHandler(event)).rejects.toMatchObject({
        status: 404
      });
    });

    test('includes pinned field in single post response', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §7.2
      // GET /api/posts/[slug] response must include pinned: boolean
      // Insert a pinned post and assert the response carries pinned: true
      const [post] = await db.insert(posts).values({
        slug: 'single-pinned-post',
        title: 'Single Pinned Post',
        s3Key: 'posts/single-pinned-post.md',
        published: true,
        pinned: true
      }).returning();
      createdPostIds.push(post.id);
      await db.insert(postStats).values({ postId: post.id });

      const event = createMockEvent({ params: { slug: 'single-pinned-post' } });
      const response = await getPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.pinned).toBe(true);
    });
  });

  describe('POST /api/posts/[slug]/view', () => {
    test('increments views', async () => {
      // Contract: POST /api/posts/test-post/view
      const [post] = await db.insert(posts).values({
        slug: 'view-post',
        title: 'View Post',
        s3Key: 'posts/view-post.md',
        published: true,
        pinned: false // Contract: §7.2
      }).returning();
      createdPostIds.push(post.id);
      await db.insert(postStats).values({
        postId: post.id,
        views: 10,
        likes: 5
      });

      const event = createMockEvent({ params: { slug: 'view-post' } });
      const response = await viewPostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.views).toBe(11);
      expect(data.likes).toBe(5);
    });

    test('returns 404 for non-existent', async () => {
      // Contract: POST /api/posts/does-not-exist/view returns 404
      const event = createMockEvent({ params: { slug: 'does-not-exist' } });

      await expect(viewPostHandler(event)).rejects.toMatchObject({
        status: 404
      });
    });
  });

  describe('POST /api/posts/[slug]/like', () => {
    test('increments likes', async () => {
      // Contract: POST /api/posts/test-post/like
      const [post] = await db.insert(posts).values({
        slug: 'like-post',
        title: 'Like Post',
        s3Key: 'posts/like-post.md',
        published: true,
        pinned: false // Contract: §7.2
      }).returning();
      createdPostIds.push(post.id);
      await db.insert(postStats).values({
        postId: post.id,
        views: 10,
        likes: 5
      });

      const event = createMockEvent({ params: { slug: 'like-post' } });
      const response = await likePostHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.views).toBe(10);
      expect(data.likes).toBe(6);
    });

    test('returns 404 for non-existent', async () => {
      // Contract: POST /api/posts/does-not-exist/like returns 404
      const event = createMockEvent({ params: { slug: 'does-not-exist' } });

      await expect(likePostHandler(event)).rejects.toMatchObject({
        status: 404
      });
    });
  });

  describe('GET /api/tags', () => {
    test('returns tags with counts', async () => {
      // Contract: GET /api/tags
      const [tag] = await db.insert(tags).values({ name: 'typescript' }).returning();
      createdTagIds.push(tag.id);

      const [post] = await db.insert(posts).values({
        slug: 'ts-post',
        title: 'TS Post',
        s3Key: 'posts/ts-post.md',
        published: true,
        pinned: false // Contract: §7.2
      }).returning();
      createdPostIds.push(post.id);
      await db.insert(postStats).values({ postId: post.id });
      await db.insert(postTags).values({ postId: post.id, tagId: tag.id });

      const event = createMockEvent({ url: 'http://localhost/api/tags' });
      const response = await getTagsHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.tags).toBeDefined();
      expect(Array.isArray(data.tags)).toBe(true);
      expect(data.count).toBeDefined();

      const tsTag = data.tags.find((t: any) => t.name === 'typescript');
      if (tsTag) {
        expect(tsTag.postCount).toBeGreaterThan(0);
      }
    });

    test('excludes empty tags', async () => {
      // Contract: Tag with no posts not in response
      const [emptyTag] = await db.insert(tags).values({ name: 'empty-tag' }).returning();
      createdTagIds.push(emptyTag.id);

      const event = createMockEvent({ url: 'http://localhost/api/tags' });
      const response = await getTagsHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      const empty = data.tags.find((t: any) => t.name === 'empty-tag');
      expect(empty).toBeUndefined();
    });
  });

  describe('GET /api/tags/[tag]', () => {
    test('returns posts for tag', async () => {
      // Contract: GET /api/tags/typescript
      const [tag] = await db.insert(tags).values({ name: 'typescript' }).returning();
      createdTagIds.push(tag.id);

      const [post] = await db.insert(posts).values({
        slug: 'tag-filter-post',
        title: 'Tag Filter Post',
        s3Key: 'posts/tag-filter-post.md',
        published: true,
        pinned: false // Contract: §7.2
      }).returning();
      createdPostIds.push(post.id);
      await db.insert(postStats).values({ postId: post.id });
      await db.insert(postTags).values({ postId: post.id, tagId: tag.id });

      const event = createMockEvent({ params: { tag: 'typescript' } });
      const response = await getTagPostsHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.posts).toBeDefined();
      const slugs = data.posts.map((p: any) => p.slug);
      expect(slugs).toContain('tag-filter-post');
    });

    test('returns empty for non-existent tag', async () => {
      // Contract: GET /api/tags/does-not-exist returns empty array
      const event = createMockEvent({ params: { tag: 'does-not-exist' } });
      const response = await getTagPostsHandler(event);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.posts).toEqual([]);
      expect(data.count).toBe(0);
    });
  });
});
