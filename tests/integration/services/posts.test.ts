/**
 * Posts service layer tests
 * Contract: specifications/03_api_layer/contract.md
 * Contract: specifications/08_pinned_posts/contract.md §3 (Phase 4)
 *
 * These tests validate the posts service functions that abstract
 * business logic from HTTP layer.
 */

import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { db, posts, postStats, tags, postTags } from '$lib/db';
import { eq } from 'drizzle-orm';
import {
  listPosts,
  getPostBySlug,
  createPost,
  updatePost,
  patchPost,
  deletePost,
  upsertPost
} from '$lib/services/posts';
import type { CreatePostRequest, UpdatePostRequest, PatchPostRequest } from '$lib/schemas/api';

describe('Posts Service Tests', () => {
  // Track created records for cleanup
  const createdPostIds: string[] = [];
  const createdTagIds: string[] = [];

  afterEach(async () => {
    // Clean up test data
    for (const postId of createdPostIds) {
      await db.delete(posts).where(eq(posts.id, postId)).catch(() => {});
    }
    for (const tagId of createdTagIds) {
      await db.delete(tags).where(eq(tags.id, tagId)).catch(() => {});
    }

    createdPostIds.length = 0;
    createdTagIds.length = 0;
  });

  describe('listPosts', () => {
    test('returns published posts only by default', async () => {
      // Contract: Database with 2 published, 1 unpublished post
      const [published1] = await db.insert(posts).values({
        slug: 'published-1',
        title: 'Published 1',
        s3Key: 'posts/published-1.md',
        published: true
      }).returning();
      createdPostIds.push(published1.id);
      await db.insert(postStats).values({ postId: published1.id });

      const [published2] = await db.insert(posts).values({
        slug: 'published-2',
        title: 'Published 2',
        s3Key: 'posts/published-2.md',
        published: true
      }).returning();
      createdPostIds.push(published2.id);
      await db.insert(postStats).values({ postId: published2.id });

      const [unpublished] = await db.insert(posts).values({
        slug: 'unpublished',
        title: 'Unpublished',
        s3Key: 'posts/unpublished.md',
        published: false
      }).returning();
      createdPostIds.push(unpublished.id);
      await db.insert(postStats).values({ postId: unpublished.id });

      const result = await listPosts({ published: true });

      expect(result.success).toBe(true);
      if (result.success) {
        const slugs = result.data.map(p => p.slug);
        expect(slugs).toContain('published-1');
        expect(slugs).toContain('published-2');
        expect(slugs).not.toContain('unpublished');
      }
    });

    test('can include unpublished posts', async () => {
      // Contract: Database with 2 published, 1 unpublished, published=undefined
      const [published] = await db.insert(posts).values({
        slug: 'published-all',
        title: 'Published',
        s3Key: 'posts/published-all.md',
        published: true
      }).returning();
      createdPostIds.push(published.id);
      await db.insert(postStats).values({ postId: published.id });

      const [unpublished] = await db.insert(posts).values({
        slug: 'unpublished-all',
        title: 'Unpublished',
        s3Key: 'posts/unpublished-all.md',
        published: false
      }).returning();
      createdPostIds.push(unpublished.id);
      await db.insert(postStats).values({ postId: unpublished.id });

      const result = await listPosts({ published: undefined });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBeGreaterThanOrEqual(2);
        const slugs = result.data.map(p => p.slug);
        expect(slugs).toContain('published-all');
        expect(slugs).toContain('unpublished-all');
      }
    });

    test('filters by tag', async () => {
      // Contract: 3 posts, 2 tagged "typescript", 1 tagged "javascript"
      const tagName1 = `typescript-${Date.now()}-${Math.random()}`;
      const tagName2 = `javascript-${Date.now()}-${Math.random()}`;
      const [tag1] = await db.insert(tags).values({ name: tagName1 }).returning();
      const [tag2] = await db.insert(tags).values({ name: tagName2 }).returning();
      createdTagIds.push(tag1.id, tag2.id);

      const [post1] = await db.insert(posts).values({
        slug: 'ts-post-1',
        title: 'TypeScript Post 1',
        s3Key: 'posts/ts-post-1.md',
        published: true
      }).returning();
      createdPostIds.push(post1.id);
      await db.insert(postStats).values({ postId: post1.id });
      await db.insert(postTags).values({ postId: post1.id, tagId: tag1.id });

      const [post2] = await db.insert(posts).values({
        slug: 'ts-post-2',
        title: 'TypeScript Post 2',
        s3Key: 'posts/ts-post-2.md',
        published: true
      }).returning();
      createdPostIds.push(post2.id);
      await db.insert(postStats).values({ postId: post2.id });
      await db.insert(postTags).values({ postId: post2.id, tagId: tag1.id });

      const [post3] = await db.insert(posts).values({
        slug: 'js-post',
        title: 'JavaScript Post',
        s3Key: 'posts/js-post.md',
        published: true
      }).returning();
      createdPostIds.push(post3.id);
      await db.insert(postStats).values({ postId: post3.id });
      await db.insert(postTags).values({ postId: post3.id, tagId: tag2.id });

      const result = await listPosts({ tag: tagName1, published: true });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(2);
        const slugs = result.data.map(p => p.slug);
        expect(slugs).toContain('ts-post-1');
        expect(slugs).toContain('ts-post-2');
        expect(slugs).not.toContain('js-post');
      }
    });

    test('respects limit and offset', async () => {
      // Contract: 10 posts, limit=5, offset=3
      const postIds: string[] = [];
      for (let i = 0; i < 10; i++) {
        const [post] = await db.insert(posts).values({
          slug: `limit-test-${i}`,
          title: `Post ${i}`,
          s3Key: `posts/limit-test-${i}.md`,
          published: true
        }).returning();
        postIds.push(post.id);
        createdPostIds.push(post.id);
        await db.insert(postStats).values({ postId: post.id });
        // Small delay to ensure different timestamps
        await new Promise(resolve => setTimeout(resolve, 5));
      }

      const result = await listPosts({ limit: 5, offset: 3, published: true });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBeLessThanOrEqual(5);
        expect(result.data.length).toBeGreaterThan(0);
      }
    });

    test('returns posts with stats and tags', async () => {
      // Contract: Post with 10 views, 5 likes, 2 tags
      const [tag1] = await db.insert(tags).values({ name: 'tag1' }).returning();
      const [tag2] = await db.insert(tags).values({ name: 'tag2' }).returning();
      createdTagIds.push(tag1.id, tag2.id);

      const [post] = await db.insert(posts).values({
        slug: 'full-post',
        title: 'Full Post',
        s3Key: 'posts/full-post.md',
        published: true
      }).returning();
      createdPostIds.push(post.id);

      await db.insert(postStats).values({
        postId: post.id,
        views: 10,
        likes: 5
      });

      await db.insert(postTags).values([
        { postId: post.id, tagId: tag1.id },
        { postId: post.id, tagId: tag2.id }
      ]);

      const result = await listPosts({ published: true });

      expect(result.success).toBe(true);
      if (result.success) {
        const fullPost = result.data.find(p => p.slug === 'full-post');
        expect(fullPost).toBeDefined();
        expect(fullPost?.stats.views).toBe(10);
        expect(fullPost?.stats.likes).toBe(5);
        expect(fullPost?.tags.length).toBe(2);
        expect(fullPost?.tags.map(t => t.name)).toContain('tag1');
        expect(fullPost?.tags.map(t => t.name)).toContain('tag2');
      }
    });
  });

  describe('getPostBySlug', () => {
    test('returns published post', async () => {
      // Contract: Published post slug, allowUnpublished=false
      const [post] = await db.insert(posts).values({
        slug: 'published-get',
        title: 'Published Get',
        s3Key: 'posts/published-get.md',
        published: true
      }).returning();
      createdPostIds.push(post.id);
      await db.insert(postStats).values({ postId: post.id });

      const result = await getPostBySlug('published-get', false);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.slug).toBe('published-get');
        expect(result.data.title).toBe('Published Get');
      }
    });

    test('rejects unpublished post by default', async () => {
      // Contract: Unpublished post slug, allowUnpublished=false
      const [post] = await db.insert(posts).values({
        slug: 'unpublished-get',
        title: 'Unpublished Get',
        s3Key: 'posts/unpublished-get.md',
        published: false
      }).returning();
      createdPostIds.push(post.id);
      await db.insert(postStats).values({ postId: post.id });

      const result = await getPostBySlug('unpublished-get', false);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Post not found');
    });

    test('can return unpublished post', async () => {
      // Contract: Unpublished post slug, allowUnpublished=true
      const [post] = await db.insert(posts).values({
        slug: 'unpublished-allowed',
        title: 'Unpublished Allowed',
        s3Key: 'posts/unpublished-allowed.md',
        published: false
      }).returning();
      createdPostIds.push(post.id);
      await db.insert(postStats).values({ postId: post.id });

      const result = await getPostBySlug('unpublished-allowed', true);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.slug).toBe('unpublished-allowed');
        expect(result.data.published).toBe(false);
      }
    });
  });

  describe('createPost', () => {
    test('creates post with generated s3Key', async () => {
      // Contract: Valid post data with slug "my-post"
      const postData: CreatePostRequest = {
        slug: 'my-post',
        title: 'My Post',
        description: 'Test post',
        published: false,
        pinned: false,
        tags: []
      };

      const result = await createPost(postData);

      expect(result.success).toBe(true);
      if (result.success) {
        createdPostIds.push(result.data.id);
        expect(result.data.s3Key).toBe('posts/my-post.md');
        expect(result.data.slug).toBe('my-post');
      }
    });

    test('initializes stats to zero', async () => {
      // Contract: Valid post data
      const postData: CreatePostRequest = {
        slug: 'stats-init',
        title: 'Stats Init',
        published: false,
        pinned: false,
        tags: []
      };

      const result = await createPost(postData);

      expect(result.success).toBe(true);
      if (result.success) {
        createdPostIds.push(result.data.id);
        expect(result.data.stats.views).toBe(0);
        expect(result.data.stats.likes).toBe(0);
      }
    });

    test('associates tags', async () => {
      // Contract: Post with tags ["typescript", "web"]
      const postData: CreatePostRequest = {
        slug: 'tagged-post',
        title: 'Tagged Post',
        published: false,
        pinned: false,
        tags: ['typescript', 'web']
      };

      const result = await createPost(postData);

      expect(result.success).toBe(true);
      if (result.success) {
        createdPostIds.push(result.data.id);
        expect(result.data.tags.length).toBe(2);
        const tagNames = result.data.tags.map(t => t.name);
        expect(tagNames).toContain('typescript');
        expect(tagNames).toContain('web');

        // Verify tags were created
        result.data.tags.forEach(tag => createdTagIds.push(tag.id));
      }
    });

    test('rejects duplicate slug', async () => {
      // Contract: Create post with existing slug
      const [existing] = await db.insert(posts).values({
        slug: 'duplicate',
        title: 'Existing',
        s3Key: 'posts/duplicate.md'
      }).returning();
      createdPostIds.push(existing.id);

      const postData: CreatePostRequest = {
        slug: 'duplicate',
        title: 'New Post',
        published: false,
        pinned: false,
        tags: []
      };

      const result = await createPost(postData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('already exists');
    });

    test('creates post with pinned: true and returns pinned: true', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §3 (Phase 4 — service layer)
      // createPost({ ..., pinned: true }) must store pinned: true and return it in PostResponse
      const postData: CreatePostRequest = {
        slug: 'service-pinned-true',
        title: 'Service Pinned True',
        published: false,
        pinned: true,
        tags: []
      };

      const result = await createPost(postData);

      expect(result.success).toBe(true);
      if (result.success) {
        createdPostIds.push(result.data.id);
        expect(result.data.pinned).toBe(true);
      }
    });

    test('creates post with pinned: false and returns pinned: false', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §3 (Phase 4 — service layer)
      // createPost({ ..., pinned: false }) must store pinned: false and return it in PostResponse
      const postData: CreatePostRequest = {
        slug: 'service-pinned-false',
        title: 'Service Pinned False',
        published: false,
        pinned: false,
        tags: []
      };

      const result = await createPost(postData);

      expect(result.success).toBe(true);
      if (result.success) {
        createdPostIds.push(result.data.id);
        expect(result.data.pinned).toBe(false);
      }
    });
  });

  describe('updatePost', () => {
    test('replaces all fields', async () => {
      // Contract: Existing post, update with new title, description, published, tags
      const [existing] = await db.insert(posts).values({
        slug: 'update-all',
        title: 'Original Title',
        description: 'Original desc',
        s3Key: 'posts/update-all.md',
        published: false
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const updateData: UpdatePostRequest = {
        title: 'New Title',
        description: 'New desc',
        published: true,
        pinned: false,
        tags: ['new-tag']
      };

      const result = await updatePost('update-all', updateData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.title).toBe('New Title');
        expect(result.data.description).toBe('New desc');
        expect(result.data.published).toBe(true);
        result.data.tags.forEach(tag => createdTagIds.push(tag.id));
      }
    });

    test('replaces tags', async () => {
      // Contract: Post with ["typescript"], update with ["javascript", "web"]
      const [tag1] = await db.insert(tags).values({ name: 'typescript' }).returning();
      createdTagIds.push(tag1.id);

      const [existing] = await db.insert(posts).values({
        slug: 'replace-tags',
        title: 'Replace Tags',
        s3Key: 'posts/replace-tags.md'
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });
      await db.insert(postTags).values({ postId: existing.id, tagId: tag1.id });

      const updateData: UpdatePostRequest = {
        title: 'Replace Tags',
        published: false,
        pinned: false,
        tags: ['javascript', 'web']
      };

      const result = await updatePost('replace-tags', updateData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.tags.length).toBe(2);
        const tagNames = result.data.tags.map(t => t.name);
        expect(tagNames).toContain('javascript');
        expect(tagNames).toContain('web');
        expect(tagNames).not.toContain('typescript');
        result.data.tags.forEach(tag => createdTagIds.push(tag.id));
      }
    });

    test('returns error for non-existent post', async () => {
      // Contract: Non-existent slug
      const updateData: UpdatePostRequest = {
        title: 'New Title',
        published: false,
        pinned: false,
        tags: []
      };

      const result = await updatePost('does-not-exist', updateData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Post not found');
    });
  });

  describe('patchPost', () => {
    test('updates only provided fields', async () => {
      // Contract: Post with title "A", update with title "B", no other fields
      const [existing] = await db.insert(posts).values({
        slug: 'patch-partial',
        title: 'Title A',
        description: 'Original desc',
        s3Key: 'posts/patch-partial.md',
        published: false
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const patchData: PatchPostRequest = {
        title: 'Title B'
      };

      const result = await patchPost('patch-partial', patchData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.title).toBe('Title B');
        expect(result.data.description).toBe('Original desc');
        expect(result.data.published).toBe(false);
      }
    });

    test('can update tags independently', async () => {
      // Contract: Update only tags field
      const [existing] = await db.insert(posts).values({
        slug: 'patch-tags',
        title: 'Patch Tags',
        s3Key: 'posts/patch-tags.md',
        published: false
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const patchData: PatchPostRequest = {
        tags: ['patched-tag']
      };

      const result = await patchPost('patch-tags', patchData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.title).toBe('Patch Tags');
        expect(result.data.published).toBe(false);
        expect(result.data.tags.length).toBe(1);
        expect(result.data.tags[0].name).toBe('patched-tag');
        createdTagIds.push(result.data.tags[0].id);
      }
    });

    test('sets pinned when patchPost called with { pinned: true }', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §3 (Phase 4 — service layer)
      // patchPost(slug, { pinned: true }) must update pinned to true in the DB
      const [existing] = await db.insert(posts).values({
        slug: 'patch-pinned-service',
        title: 'Patch Pinned Service',
        s3Key: 'posts/patch-pinned-service.md',
        published: false,
        pinned: false
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const patchData: PatchPostRequest = {
        pinned: true
      };

      const result = await patchPost('patch-pinned-service', patchData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.pinned).toBe(true);
      }
    });

    test('leaves pinned unchanged when patchPost called without pinned field', async () => {
      // Contract: specifications/08_pinned_posts/contract.md §3 (Phase 4 — service layer)
      // patchPost(slug, { title: 'X' }) must NOT change the pinned field
      // (i.e., if pinned was true before, it remains true)
      const [existing] = await db.insert(posts).values({
        slug: 'patch-pinned-preserve-service',
        title: 'Original Title',
        s3Key: 'posts/patch-pinned-preserve-service.md',
        published: false,
        pinned: true
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const patchData: PatchPostRequest = {
        title: 'New Title'
        // pinned intentionally absent
      };

      const result = await patchPost('patch-pinned-preserve-service', patchData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.pinned).toBe(true);
      }
    });
  });

  describe('deletePost', () => {
    test('removes post and cascades', async () => {
      // Contract: Post with stats and tags
      const [tag] = await db.insert(tags).values({ name: 'delete-tag' }).returning();
      createdTagIds.push(tag.id);

      const [post] = await db.insert(posts).values({
        slug: 'delete-cascade',
        title: 'Delete Cascade',
        s3Key: 'posts/delete-cascade.md'
      }).returning();
      await db.insert(postStats).values({ postId: post.id });
      await db.insert(postTags).values({ postId: post.id, tagId: tag.id });

      const result = await deletePost('delete-cascade');

      expect(result.success).toBe(true);

      // Verify post deleted
      const postsAfterDelete = await db.select().from(posts).where(eq(posts.id, post.id));
      expect(postsAfterDelete.length).toBe(0);

      // Verify stats deleted (cascade)
      const stats = await db.select().from(postStats).where(eq(postStats.postId, post.id));
      expect(stats.length).toBe(0);

      // Verify post_tags deleted (cascade)
      const associations = await db.select().from(postTags).where(eq(postTags.postId, post.id));
      expect(associations.length).toBe(0);

      // Verify tag still exists (not cascade deleted)
      const tagStillExists = await db.select().from(tags).where(eq(tags.id, tag.id));
      expect(tagStillExists.length).toBe(1);
    });

    test('returns error for non-existent post', async () => {
      // Contract: Non-existent slug
      const result = await deletePost('does-not-exist');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Post not found');
    });
  });

  describe('upsertPost', () => {
    test('creates new post if not exists', async () => {
      // Contract: New post data
      const postData: CreatePostRequest = {
        slug: 'upsert-new',
        title: 'Upsert New',
        published: false,
        pinned: false,
        tags: []
      };

      const result = await upsertPost(postData);

      expect(result.success).toBe(true);
      if (result.success) {
        createdPostIds.push(result.data.id);
        expect(result.data.slug).toBe('upsert-new');
      }
    });

    test('updates existing post if exists', async () => {
      // Contract: Existing post slug, different title
      const [existing] = await db.insert(posts).values({
        slug: 'upsert-existing',
        title: 'Original',
        s3Key: 'posts/upsert-existing.md'
      }).returning();
      createdPostIds.push(existing.id);
      await db.insert(postStats).values({ postId: existing.id });

      const postData: CreatePostRequest = {
        slug: 'upsert-existing',
        title: 'Updated',
        published: true,
        pinned: false,
        tags: []
      };

      const result = await upsertPost(postData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe(existing.id);
        expect(result.data.title).toBe('Updated');
        expect(result.data.published).toBe(true);

        // Verify not duplicated
        const allPosts = await db.select().from(posts).where(eq(posts.slug, 'upsert-existing'));
        expect(allPosts.length).toBe(1);
      }
    });
  });
});
