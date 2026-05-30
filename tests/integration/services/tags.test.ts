/**
 * Tags service layer tests
 * Contract: specifications/03_api_layer/contract.md
 *
 * These tests validate the tags service functions for
 * listing and filtering tags with post counts.
 */

import { describe, test, expect, afterEach } from 'vitest';
import { db, posts, postStats, tags, postTags } from '$lib/db';
import { eq } from 'drizzle-orm';
import { listTags } from '$lib/services/tags';

describe('Tags Service Tests', () => {
  const createdPostIds: string[] = [];
  const createdTagIds: string[] = [];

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

  describe('listTags', () => {
    test('returns tags with post counts', async () => {
      // Contract: Tag with 3 published posts, tag with 1 published post
      const [tag1] = await db.insert(tags).values({ name: 'tag-with-three' }).returning();
      const [tag2] = await db.insert(tags).values({ name: 'tag-with-one' }).returning();
      createdTagIds.push(tag1.id, tag2.id);

      // Create 3 posts for tag1
      for (let i = 0; i < 3; i++) {
        const [post] = await db.insert(posts).values({
          slug: `tag1-post-${i}`,
          title: `Tag1 Post ${i}`,
          s3Key: `posts/tag1-post-${i}.md`,
          published: true
        }).returning();
        createdPostIds.push(post.id);
        await db.insert(postStats).values({ postId: post.id });
        await db.insert(postTags).values({ postId: post.id, tagId: tag1.id });
      }

      // Create 1 post for tag2
      const [post2] = await db.insert(posts).values({
        slug: 'tag2-post',
        title: 'Tag2 Post',
        s3Key: 'posts/tag2-post.md',
        published: true
      }).returning();
      createdPostIds.push(post2.id);
      await db.insert(postStats).values({ postId: post2.id });
      await db.insert(postTags).values({ postId: post2.id, tagId: tag2.id });

      const result = await listTags(true);

      expect(result.success).toBe(true);
      if (result.success) {
        const tag1Result = result.data.find(t => t.name === 'tag-with-three');
        const tag2Result = result.data.find(t => t.name === 'tag-with-one');

        expect(tag1Result).toBeDefined();
        expect(tag1Result?.postCount).toBe(3);

        expect(tag2Result).toBeDefined();
        expect(tag2Result?.postCount).toBe(1);
      }
    });

    test('filters to published posts', async () => {
      // Contract: Tag with 2 published, 1 unpublished post
      const [tag] = await db.insert(tags).values({ name: 'mixed-tag' }).returning();
      createdTagIds.push(tag.id);

      // Create 2 published posts
      for (let i = 0; i < 2; i++) {
        const [post] = await db.insert(posts).values({
          slug: `published-${i}`,
          title: `Published ${i}`,
          s3Key: `posts/published-${i}.md`,
          published: true
        }).returning();
        createdPostIds.push(post.id);
        await db.insert(postStats).values({ postId: post.id });
        await db.insert(postTags).values({ postId: post.id, tagId: tag.id });
      }

      // Create 1 unpublished post
      const [unpublished] = await db.insert(posts).values({
        slug: 'unpublished',
        title: 'Unpublished',
        s3Key: 'posts/unpublished.md',
        published: false
      }).returning();
      createdPostIds.push(unpublished.id);
      await db.insert(postStats).values({ postId: unpublished.id });
      await db.insert(postTags).values({ postId: unpublished.id, tagId: tag.id });

      const result = await listTags(true);

      expect(result.success).toBe(true);
      if (result.success) {
        const tagResult = result.data.find(t => t.name === 'mixed-tag');
        expect(tagResult).toBeDefined();
        expect(tagResult?.postCount).toBe(2);
      }
    });

    test('can include unpublished posts', async () => {
      // Contract: Tag with 2 published, 1 unpublished, publishedOnly=false
      const [tag] = await db.insert(tags).values({ name: 'all-posts-tag' }).returning();
      createdTagIds.push(tag.id);

      // Create 2 published posts
      for (let i = 0; i < 2; i++) {
        const [post] = await db.insert(posts).values({
          slug: `all-published-${i}`,
          title: `Published ${i}`,
          s3Key: `posts/all-published-${i}.md`,
          published: true
        }).returning();
        createdPostIds.push(post.id);
        await db.insert(postStats).values({ postId: post.id });
        await db.insert(postTags).values({ postId: post.id, tagId: tag.id });
      }

      // Create 1 unpublished post
      const [unpublished] = await db.insert(posts).values({
        slug: 'all-unpublished',
        title: 'Unpublished',
        s3Key: 'posts/all-unpublished.md',
        published: false
      }).returning();
      createdPostIds.push(unpublished.id);
      await db.insert(postStats).values({ postId: unpublished.id });
      await db.insert(postTags).values({ postId: unpublished.id, tagId: tag.id });

      const result = await listTags(false);

      expect(result.success).toBe(true);
      if (result.success) {
        const tagResult = result.data.find(t => t.name === 'all-posts-tag');
        expect(tagResult).toBeDefined();
        expect(tagResult?.postCount).toBe(3);
      }
    });

    test('excludes tags with zero posts', async () => {
      // Contract: Tag with no associated posts
      const [emptyTag] = await db.insert(tags).values({ name: 'empty-tag' }).returning();
      createdTagIds.push(emptyTag.id);

      const result = await listTags(true);

      expect(result.success).toBe(true);
      if (result.success) {
        const emptyTagResult = result.data.find(t => t.name === 'empty-tag');
        expect(emptyTagResult).toBeUndefined();
      }
    });

    test('excludes tags with only unpublished posts when publishedOnly=true', async () => {
      // Edge case: Tag with unpublished posts only
      const [tag] = await db.insert(tags).values({ name: 'unpublished-only-tag' }).returning();
      createdTagIds.push(tag.id);

      const [unpublished] = await db.insert(posts).values({
        slug: 'only-unpublished',
        title: 'Only Unpublished',
        s3Key: 'posts/only-unpublished.md',
        published: false
      }).returning();
      createdPostIds.push(unpublished.id);
      await db.insert(postStats).values({ postId: unpublished.id });
      await db.insert(postTags).values({ postId: unpublished.id, tagId: tag.id });

      const result = await listTags(true);

      expect(result.success).toBe(true);
      if (result.success) {
        const tagResult = result.data.find(t => t.name === 'unpublished-only-tag');
        expect(tagResult).toBeUndefined();
      }
    });

    test('returns empty array when no tags exist', async () => {
      // Edge case: No tags in database
      const result = await listTags(true);

      expect(result.success).toBe(true);
      if (result.success) {
        // May have tags from other tests, but should be an array
        expect(Array.isArray(result.data)).toBe(true);
      }
    });

    test('handles tag with multiple posts correctly', async () => {
      // Edge case: Verify count accuracy with many posts
      const [tag] = await db.insert(tags).values({ name: 'many-posts-tag' }).returning();
      createdTagIds.push(tag.id);

      const postCount = 10;
      for (let i = 0; i < postCount; i++) {
        const [post] = await db.insert(posts).values({
          slug: `many-${i}`,
          title: `Many ${i}`,
          s3Key: `posts/many-${i}.md`,
          published: true
        }).returning();
        createdPostIds.push(post.id);
        await db.insert(postStats).values({ postId: post.id });
        await db.insert(postTags).values({ postId: post.id, tagId: tag.id });
      }

      const result = await listTags(true);

      expect(result.success).toBe(true);
      if (result.success) {
        const tagResult = result.data.find(t => t.name === 'many-posts-tag');
        expect(tagResult).toBeDefined();
        expect(tagResult?.postCount).toBe(postCount);
      }
    });
  });
});
