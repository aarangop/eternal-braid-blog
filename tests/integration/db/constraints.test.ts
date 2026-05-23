/**
 * Foreign key and constraint tests for database setup
 * Contract: specifications/02_database_setup/contract.md
 *
 * These tests validate that all foreign key constraints, unique constraints,
 * and cascade deletes work correctly.
 */

import { describe, test, expect, afterEach } from 'vitest';
import { db, posts, postStats, tags, postTags, users, sessions } from '$lib/db';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';

describe('Foreign Key and Constraint Tests', () => {
  // Track created records for cleanup
  const createdPostIds: string[] = [];
  const createdTagIds: string[] = [];
  const createdUserIds: string[] = [];

  afterEach(async () => {
    // Clean up test data
    for (const userId of createdUserIds) {
      await db.delete(users).where(eq(users.id, userId)).catch(() => {});
    }
    for (const postId of createdPostIds) {
      await db.delete(posts).where(eq(posts.id, postId)).catch(() => {});
    }
    for (const tagId of createdTagIds) {
      await db.delete(tags).where(eq(tags.id, tagId)).catch(() => {});
    }

    createdUserIds.length = 0;
    createdPostIds.length = 0;
    createdTagIds.length = 0;
  });

  describe('Cascade Deletes', () => {
    test('deleting post cascades to post_stats', async () => {
      // Contract: ON DELETE CASCADE from posts to post_stats
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'cascade-stats-test',
          title: 'Cascade Stats Test',
          s3Key: 'posts/cascade-stats.md'
        })
        .returning();

      createdPostIds.push(post.id);

      await db.insert(postStats).values({ postId: post.id });

      // Verify stats exist
      const statsBefore = await db
        .select()
        .from(postStats)
        .where(eq(postStats.postId, post.id));
      expect(statsBefore.length).toBe(1);

      // Delete post
      await db.delete(posts).where(eq(posts.id, post.id));

      // Verify stats are automatically deleted
      const statsAfter = await db
        .select()
        .from(postStats)
        .where(eq(postStats.postId, post.id));
      expect(statsAfter.length).toBe(0);

      // Remove from tracking since it's deleted
      const index = createdPostIds.indexOf(post.id);
      if (index > -1) createdPostIds.splice(index, 1);
    });

    test('deleting post cascades to post_tags', async () => {
      // Contract: ON DELETE CASCADE from posts to post_tags, tag remains
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'cascade-tags-test',
          title: 'Cascade Tags Test',
          s3Key: 'posts/cascade-tags.md'
        })
        .returning();

      createdPostIds.push(post.id);

      const [tag] = await db
        .insert(tags)
        .values({ name: 'cascade-test-tag' })
        .returning();

      createdTagIds.push(tag.id);

      await db.insert(postTags).values({
        postId: post.id,
        tagId: tag.id
      });

      // Verify association exists
      const associationsBefore = await db
        .select()
        .from(postTags)
        .where(eq(postTags.postId, post.id));
      expect(associationsBefore.length).toBe(1);

      // Delete post
      await db.delete(posts).where(eq(posts.id, post.id));

      // Verify post_tags row is deleted
      const associationsAfter = await db
        .select()
        .from(postTags)
        .where(eq(postTags.postId, post.id));
      expect(associationsAfter.length).toBe(0);

      // Verify tag still exists
      const [tagAfter] = await db
        .select()
        .from(tags)
        .where(eq(tags.id, tag.id));
      expect(tagAfter).toBeDefined();
      expect(tagAfter.name).toBe('cascade-test-tag');

      // Remove from tracking
      const index = createdPostIds.indexOf(post.id);
      if (index > -1) createdPostIds.splice(index, 1);
    });

    test('deleting tag cascades to post_tags', async () => {
      // Contract: ON DELETE CASCADE from tags to post_tags, post remains
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'tag-cascade-test',
          title: 'Tag Cascade Test',
          s3Key: 'posts/tag-cascade.md'
        })
        .returning();

      createdPostIds.push(post.id);

      const [tag] = await db
        .insert(tags)
        .values({ name: 'deletable-tag' })
        .returning();

      createdTagIds.push(tag.id);

      await db.insert(postTags).values({
        postId: post.id,
        tagId: tag.id
      });

      // Delete tag
      await db.delete(tags).where(eq(tags.id, tag.id));

      // Verify post_tags row is deleted
      const associations = await db
        .select()
        .from(postTags)
        .where(eq(postTags.tagId, tag.id));
      expect(associations.length).toBe(0);

      // Verify post still exists
      const [postAfter] = await db
        .select()
        .from(posts)
        .where(eq(posts.id, post.id));
      expect(postAfter).toBeDefined();
      expect(postAfter.slug).toBe('tag-cascade-test');

      // Remove from tracking
      const index = createdTagIds.indexOf(tag.id);
      if (index > -1) createdTagIds.splice(index, 1);
    });

    test('deleting user cascades to sessions', async () => {
      // Contract: ON DELETE CASCADE from users to sessions
      const passwordHash = await bcrypt.hash('password', 10);
      const [user] = await db
        .insert(users)
        .values({
          username: 'cascade-user',
          passwordHash
        })
        .returning();

      createdUserIds.push(user.id);

      const sessionId = 'cascade-session-' + Math.random();
      await db.insert(sessions).values({
        id: sessionId,
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      });

      // Verify session exists
      const sessionsBefore = await db
        .select()
        .from(sessions)
        .where(eq(sessions.userId, user.id));
      expect(sessionsBefore.length).toBe(1);

      // Delete user
      await db.delete(users).where(eq(users.id, user.id));

      // Verify sessions are deleted
      const sessionsAfter = await db
        .select()
        .from(sessions)
        .where(eq(sessions.userId, user.id));
      expect(sessionsAfter.length).toBe(0);

      // Remove from tracking
      const index = createdUserIds.indexOf(user.id);
      if (index > -1) createdUserIds.splice(index, 1);
    });
  });

  describe('Unique Constraints', () => {
    test('cannot insert duplicate slug', async () => {
      // Contract: Unique constraint on posts.slug
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'unique-slug',
          title: 'First Post',
          s3Key: 'posts/first.md'
        })
        .returning();

      createdPostIds.push(post.id);

      // Attempt to insert duplicate slug
      await expect(
        db.insert(posts).values({
          slug: 'unique-slug',
          title: 'Second Post',
          s3Key: 'posts/second.md'
        })
      ).rejects.toThrow();
    });

    test('cannot insert duplicate username', async () => {
      // Contract: Unique constraint on users.username
      const passwordHash = await bcrypt.hash('password', 10);
      const [user] = await db
        .insert(users)
        .values({
          username: 'unique-user',
          passwordHash
        })
        .returning();

      createdUserIds.push(user.id);

      // Attempt to insert duplicate username
      await expect(
        db.insert(users).values({
          username: 'unique-user',
          passwordHash
        })
      ).rejects.toThrow();
    });

    test('cannot insert duplicate tag name', async () => {
      // Contract: Unique constraint on tags.name
      const [tag] = await db
        .insert(tags)
        .values({ name: 'unique-tag' })
        .returning();

      createdTagIds.push(tag.id);

      // Attempt to insert duplicate tag name
      await expect(
        db.insert(tags).values({ name: 'unique-tag' })
      ).rejects.toThrow();
    });

    test('cannot insert duplicate post_tag', async () => {
      // Contract: Composite primary key prevents duplicate associations
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'duplicate-assoc',
          title: 'Duplicate Association Test',
          s3Key: 'posts/duplicate-assoc.md'
        })
        .returning();

      createdPostIds.push(post.id);

      const [tag] = await db
        .insert(tags)
        .values({ name: 'duplicate-assoc-tag' })
        .returning();

      createdTagIds.push(tag.id);

      await db.insert(postTags).values({
        postId: post.id,
        tagId: tag.id
      });

      // Attempt to insert duplicate association
      await expect(
        db.insert(postTags).values({
          postId: post.id,
          tagId: tag.id
        })
      ).rejects.toThrow();
    });
  });

  describe('Foreign Key Constraints', () => {
    test('cannot insert post_stats for non-existent post', async () => {
      // Contract: Foreign key constraint on post_stats.post_id
      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      await expect(
        db.insert(postStats).values({
          postId: nonExistentId
        })
      ).rejects.toThrow();
    });

    test('cannot insert session for non-existent user', async () => {
      // Contract: Foreign key constraint on sessions.user_id
      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      await expect(
        db.insert(sessions).values({
          id: 'invalid-session',
          userId: nonExistentId,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
        })
      ).rejects.toThrow();
    });

    test('cannot insert post_tags for non-existent post', async () => {
      // Contract: Foreign key constraint on post_tags.post_id
      const [tag] = await db
        .insert(tags)
        .values({ name: 'orphan-tag-test' })
        .returning();

      createdTagIds.push(tag.id);

      const nonExistentPostId = '00000000-0000-0000-0000-000000000000';

      await expect(
        db.insert(postTags).values({
          postId: nonExistentPostId,
          tagId: tag.id
        })
      ).rejects.toThrow();
    });

    test('cannot insert post_tags for non-existent tag', async () => {
      // Contract: Foreign key constraint on post_tags.tag_id
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'orphan-post-test',
          title: 'Orphan Post Test',
          s3Key: 'posts/orphan.md'
        })
        .returning();

      createdPostIds.push(post.id);

      const nonExistentTagId = '00000000-0000-0000-0000-000000000000';

      await expect(
        db.insert(postTags).values({
          postId: post.id,
          tagId: nonExistentTagId
        })
      ).rejects.toThrow();
    });
  });

  describe('NOT NULL Constraints', () => {
    test('cannot insert post without required fields', async () => {
      // Contract: NOT NULL constraints on posts table
      await expect(
        db.insert(posts).values({
          // Missing slug, title, s3Key
        } as any)
      ).rejects.toThrow();
    });

    test('cannot insert user without username', async () => {
      // Contract: NOT NULL constraint on users.username
      const passwordHash = await bcrypt.hash('password', 10);

      await expect(
        db.insert(users).values({
          passwordHash
        } as any)
      ).rejects.toThrow();
    });

    test('cannot insert user without password_hash', async () => {
      // Contract: NOT NULL constraint on users.password_hash
      await expect(
        db.insert(users).values({
          username: 'no-password'
        } as any)
      ).rejects.toThrow();
    });

    test('cannot insert tag without name', async () => {
      // Contract: NOT NULL constraint on tags.name
      await expect(
        db.insert(tags).values({} as any)
      ).rejects.toThrow();
    });
  });
});
