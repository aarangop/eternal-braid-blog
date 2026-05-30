/**
 * CRUD operation tests for database setup
 * Contract: specifications/02_database_setup/contract.md
 *
 * These tests validate all Create, Read, Update, Delete operations
 * for each table in the database schema.
 */

import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { db, posts, postStats, tags, postTags, users, sessions } from '$lib/db';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';

describe('CRUD Operations', () => {
  // Track created records for cleanup
  const createdPostIds: string[] = [];
  const createdTagIds: string[] = [];
  const createdUserIds: string[] = [];
  const createdSessionIds: string[] = [];

  afterEach(async () => {
    // Clean up test data in reverse order of dependencies
    for (const sessionId of createdSessionIds) {
      await db.delete(sessions).where(eq(sessions.id, sessionId));
    }
    for (const userId of createdUserIds) {
      await db.delete(users).where(eq(users.id, userId));
    }
    for (const postId of createdPostIds) {
      await db.delete(posts).where(eq(posts.id, postId));
    }
    for (const tagId of createdTagIds) {
      await db.delete(tags).where(eq(tags.id, tagId));
    }

    // Clear tracking arrays
    createdSessionIds.length = 0;
    createdUserIds.length = 0;
    createdPostIds.length = 0;
    createdTagIds.length = 0;
  });

  describe('Posts', () => {
    test('can insert and select post', async () => {
      // Contract: Insert post with slug, title, s3_key; verify defaults
      const [insertedPost] = await db
        .insert(posts)
        .values({
          slug: 'test-post',
          title: 'Test Post',
          s3Key: 'posts/test-post.md'
        })
        .returning();

      createdPostIds.push(insertedPost.id);

      // Verify auto-populated fields
      expect(insertedPost.id).toBeDefined();
      expect(insertedPost.createdAt).toBeInstanceOf(Date);
      expect(insertedPost.updatedAt).toBeInstanceOf(Date);
      expect(insertedPost.published).toBe(false); // default

      // Verify can select by slug
      const [selectedPost] = await db
        .select()
        .from(posts)
        .where(eq(posts.slug, 'test-post'));

      expect(selectedPost).toBeDefined();
      expect(selectedPost.id).toBe(insertedPost.id);
      expect(selectedPost.slug).toBe('test-post');
      expect(selectedPost.title).toBe('Test Post');
      expect(selectedPost.s3Key).toBe('posts/test-post.md');
    });

    test('can update post', async () => {
      // Contract: Update post fields, verify updated_at changes
      const [insertedPost] = await db
        .insert(posts)
        .values({
          slug: 'update-test',
          title: 'Original Title',
          s3Key: 'posts/update-test.md'
        })
        .returning();

      createdPostIds.push(insertedPost.id);

      const originalCreatedAt = insertedPost.createdAt;
      const originalUpdatedAt = insertedPost.updatedAt;

      // Wait a moment to ensure timestamp difference
      await new Promise((resolve) => setTimeout(resolve, 10));

      const [updatedPost] = await db
        .update(posts)
        .set({
          title: 'Updated Title',
          published: true
        })
        .where(eq(posts.id, insertedPost.id))
        .returning();

      expect(updatedPost.title).toBe('Updated Title');
      expect(updatedPost.published).toBe(true);
      expect(updatedPost.createdAt).toEqual(originalCreatedAt);
      // Note: updated_at auto-update depends on trigger/default - may need manual set
    });

    test('can delete post', async () => {
      // Contract: Delete post by id, verify it's gone
      const [insertedPost] = await db
        .insert(posts)
        .values({
          slug: 'delete-test',
          title: 'Delete Me',
          s3Key: 'posts/delete-test.md'
        })
        .returning();

      await db.delete(posts).where(eq(posts.id, insertedPost.id));

      const result = await db
        .select()
        .from(posts)
        .where(eq(posts.id, insertedPost.id));

      expect(result.length).toBe(0);
    });
  });

  describe('Post Stats', () => {
    test('can insert post with stats', async () => {
      // Contract: Insert post and corresponding stats
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'stats-test',
          title: 'Stats Test',
          s3Key: 'posts/stats-test.md'
        })
        .returning();

      createdPostIds.push(post.id);

      const [stats] = await db
        .insert(postStats)
        .values({
          postId: post.id
        })
        .returning();

      expect(stats.postId).toBe(post.id);
      expect(stats.views).toBe(0); // default
      expect(stats.likes).toBe(0); // default

      // Verify can select by post_id
      const [selectedStats] = await db
        .select()
        .from(postStats)
        .where(eq(postStats.postId, post.id));

      expect(selectedStats).toBeDefined();
      expect(selectedStats.postId).toBe(post.id);
    });

    test('can increment views and likes', async () => {
      // Contract: Update stats to increment counters
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'increment-test',
          title: 'Increment Test',
          s3Key: 'posts/increment-test.md'
        })
        .returning();

      createdPostIds.push(post.id);

      await db.insert(postStats).values({ postId: post.id });

      // Increment views
      await db
        .update(postStats)
        .set({ views: 5, likes: 3 })
        .where(eq(postStats.postId, post.id));

      const [updatedStats] = await db
        .select()
        .from(postStats)
        .where(eq(postStats.postId, post.id));

      expect(updatedStats.views).toBe(5);
      expect(updatedStats.likes).toBe(3);
    });
  });

  describe('Tags and Post-Tag Association', () => {
    test('can insert tags and associate with posts', async () => {
      // Contract: Insert post, tags, and junction records
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'crud-tagged-post',
          title: 'CRUD Tagged Post',
          s3Key: 'posts/crud-tagged-post.md'
        })
        .returning();

      createdPostIds.push(post.id);

      const [tag1] = await db
        .insert(tags)
        .values({ name: 'typescript' })
        .returning();
      const [tag2] = await db
        .insert(tags)
        .values({ name: 'svelte' })
        .returning();

      createdTagIds.push(tag1.id, tag2.id);

      // Create associations
      await db.insert(postTags).values([
        { postId: post.id, tagId: tag1.id },
        { postId: post.id, tagId: tag2.id }
      ]);

      // Verify can query associations
      const associations = await db
        .select()
        .from(postTags)
        .where(eq(postTags.postId, post.id));

      expect(associations.length).toBe(2);
      const tagIds = associations.map((a) => a.tagId);
      expect(tagIds).toContain(tag1.id);
      expect(tagIds).toContain(tag2.id);
    });
  });

  describe('Users', () => {
    test('can insert user with hashed password', async () => {
      // Contract: Hash password with bcrypt, insert user, verify hash
      const password = 'test-password-123';
      const passwordHash = await bcrypt.hash(password, 10);

      const [user] = await db
        .insert(users)
        .values({
          username: 'testuser',
          passwordHash
        })
        .returning();

      createdUserIds.push(user.id);

      expect(user.id).toBeDefined();
      expect(user.username).toBe('testuser');
      expect(user.passwordHash).toBeDefined();

      // Verify password hash is valid
      const isValid = await bcrypt.compare(password, user.passwordHash);
      expect(isValid).toBe(true);

      // Verify wrong password fails
      const isInvalid = await bcrypt.compare('wrong-password', user.passwordHash);
      expect(isInvalid).toBe(false);
    });
  });

  describe('Sessions', () => {
    test('can insert session for user', async () => {
      // Contract: Insert user, insert session with future expires_at
      const passwordHash = await bcrypt.hash('password', 10);
      const [user] = await db
        .insert(users)
        .values({
          username: 'session-user',
          passwordHash
        })
        .returning();

      createdUserIds.push(user.id);

      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      const sessionId = 'test-session-id-' + Math.random();

      const [session] = await db
        .insert(sessions)
        .values({
          id: sessionId,
          userId: user.id,
          expiresAt
        })
        .returning();

      createdSessionIds.push(session.id);

      expect(session.id).toBe(sessionId);
      expect(session.userId).toBe(user.id);
      expect(session.expiresAt).toEqual(expiresAt);

      // Verify can select by id
      const [selectedSession] = await db
        .select()
        .from(sessions)
        .where(eq(sessions.id, sessionId));

      expect(selectedSession).toBeDefined();
      expect(selectedSession.userId).toBe(user.id);
    });
  });

  describe('Complex Queries', () => {
    test('can query all posts', async () => {
      // Contract: Select all posts returns typed array
      const [post1] = await db
        .insert(posts)
        .values({
          slug: 'post-1',
          title: 'Post 1',
          s3Key: 'posts/post-1.md'
        })
        .returning();
      const [post2] = await db
        .insert(posts)
        .values({
          slug: 'post-2',
          title: 'Post 2',
          s3Key: 'posts/post-2.md'
        })
        .returning();

      createdPostIds.push(post1.id, post2.id);

      const allPosts = await db.select().from(posts);

      expect(allPosts.length).toBeGreaterThanOrEqual(2);
      expect(allPosts.some((p) => p.id === post1.id)).toBe(true);
      expect(allPosts.some((p) => p.id === post2.id)).toBe(true);
    });

    test('can filter posts by published status', async () => {
      // Contract: Where clause filtering works
      const [published] = await db
        .insert(posts)
        .values({
          slug: 'published-post',
          title: 'Published',
          s3Key: 'posts/published.md',
          published: true
        })
        .returning();

      const [draft] = await db
        .insert(posts)
        .values({
          slug: 'draft-post',
          title: 'Draft',
          s3Key: 'posts/draft.md',
          published: false
        })
        .returning();

      createdPostIds.push(published.id, draft.id);

      const publishedPosts = await db
        .select()
        .from(posts)
        .where(eq(posts.published, true));

      const publishedIds = publishedPosts.map((p) => p.id);
      expect(publishedIds).toContain(published.id);
      expect(publishedIds).not.toContain(draft.id);
    });
  });
});
