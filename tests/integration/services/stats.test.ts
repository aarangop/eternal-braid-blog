/**
 * Stats service layer tests
 * Contract: specifications/03_api_layer/contract.md
 *
 * These tests validate the stats service functions for
 * incrementing views and likes.
 */

import { describe, test, expect, afterEach } from 'vitest';
import { db, posts, postStats } from '$lib/db';
import { eq } from 'drizzle-orm';
import { incrementViews, incrementLikes } from '$lib/services/stats';

describe('Stats Service Tests', () => {
  const createdPostIds: string[] = [];

  afterEach(async () => {
    for (const postId of createdPostIds) {
      await db.delete(posts).where(eq(posts.id, postId)).catch(() => {});
    }
    createdPostIds.length = 0;
  });

  describe('incrementViews', () => {
    test('increments by 1', async () => {
      // Contract: Post with 5 views
      const [post] = await db.insert(posts).values({
        slug: 'views-test',
        title: 'Views Test',
        s3Key: 'posts/views-test.md'
      }).returning();
      createdPostIds.push(post.id);

      await db.insert(postStats).values({
        postId: post.id,
        views: 5,
        likes: 3
      });

      const result = await incrementViews('views-test');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.views).toBe(6);
        expect(result.data.likes).toBe(3); // unchanged
      }

      // Verify database updated
      const [stats] = await db.select().from(postStats).where(eq(postStats.postId, post.id));
      expect(stats.views).toBe(6);
    });

    test('is atomic', async () => {
      // Contract: Concurrent increment calls
      const [post] = await db.insert(posts).values({
        slug: 'atomic-views',
        title: 'Atomic Views',
        s3Key: 'posts/atomic-views.md'
      }).returning();
      createdPostIds.push(post.id);

      await db.insert(postStats).values({
        postId: post.id,
        views: 0,
        likes: 0
      });

      // Perform multiple concurrent increments
      const increments = 5;
      await Promise.all(
        Array.from({ length: increments }, () => incrementViews('atomic-views'))
      );

      // Verify all increments counted correctly
      const [stats] = await db.select().from(postStats).where(eq(postStats.postId, post.id));
      expect(stats.views).toBe(increments);
    });

    test('returns error for non-existent post', async () => {
      // Contract: Non-existent slug
      const result = await incrementViews('does-not-exist');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Post not found');
    });

    test('starts from zero for new stats', async () => {
      // Contract: Post with default stats (0 views)
      const [post] = await db.insert(posts).values({
        slug: 'zero-views',
        title: 'Zero Views',
        s3Key: 'posts/zero-views.md'
      }).returning();
      createdPostIds.push(post.id);

      await db.insert(postStats).values({
        postId: post.id
      });

      const result = await incrementViews('zero-views');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.views).toBe(1);
        expect(result.data.likes).toBe(0);
      }
    });
  });

  describe('incrementLikes', () => {
    test('increments by 1', async () => {
      // Contract: Post with 3 likes
      const [post] = await db.insert(posts).values({
        slug: 'likes-test',
        title: 'Likes Test',
        s3Key: 'posts/likes-test.md'
      }).returning();
      createdPostIds.push(post.id);

      await db.insert(postStats).values({
        postId: post.id,
        views: 10,
        likes: 3
      });

      const result = await incrementLikes('likes-test');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.views).toBe(10); // unchanged
        expect(result.data.likes).toBe(4);
      }

      // Verify database updated
      const [stats] = await db.select().from(postStats).where(eq(postStats.postId, post.id));
      expect(stats.likes).toBe(4);
    });

    test('is atomic', async () => {
      // Contract: Concurrent increment calls
      const [post] = await db.insert(posts).values({
        slug: 'atomic-likes',
        title: 'Atomic Likes',
        s3Key: 'posts/atomic-likes.md'
      }).returning();
      createdPostIds.push(post.id);

      await db.insert(postStats).values({
        postId: post.id,
        views: 0,
        likes: 0
      });

      // Perform multiple concurrent increments
      const increments = 5;
      await Promise.all(
        Array.from({ length: increments }, () => incrementLikes('atomic-likes'))
      );

      // Verify all increments counted correctly
      const [stats] = await db.select().from(postStats).where(eq(postStats.postId, post.id));
      expect(stats.likes).toBe(increments);
    });

    test('returns error for non-existent post', async () => {
      // Contract: Non-existent slug
      const result = await incrementLikes('does-not-exist');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Post not found');
    });

    test('starts from zero for new stats', async () => {
      // Contract: Post with default stats (0 likes)
      const [post] = await db.insert(posts).values({
        slug: 'zero-likes',
        title: 'Zero Likes',
        s3Key: 'posts/zero-likes.md'
      }).returning();
      createdPostIds.push(post.id);

      await db.insert(postStats).values({
        postId: post.id
      });

      const result = await incrementLikes('zero-likes');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.views).toBe(0);
        expect(result.data.likes).toBe(1);
      }
    });
  });

  describe('Edge Cases', () => {
    test('handles large view counts', async () => {
      // Edge case: Increment from large number
      const [post] = await db.insert(posts).values({
        slug: 'large-views',
        title: 'Large Views',
        s3Key: 'posts/large-views.md'
      }).returning();
      createdPostIds.push(post.id);

      await db.insert(postStats).values({
        postId: post.id,
        views: 999999,
        likes: 0
      });

      const result = await incrementViews('large-views');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.views).toBe(1000000);
      }
    });

    test('handles large like counts', async () => {
      // Edge case: Increment from large number
      const [post] = await db.insert(posts).values({
        slug: 'large-likes',
        title: 'Large Likes',
        s3Key: 'posts/large-likes.md'
      }).returning();
      createdPostIds.push(post.id);

      await db.insert(postStats).values({
        postId: post.id,
        views: 0,
        likes: 999999
      });

      const result = await incrementLikes('large-likes');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.likes).toBe(1000000);
      }
    });
  });
});
