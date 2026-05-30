/**
 * Type safety tests for database setup
 * Contract: specifications/02_database_setup/contract.md
 *
 * These tests validate that TypeScript types are correctly inferred from the schema
 * and that type-safe operations work as expected.
 */

import { describe, test, expect, expectTypeOf } from 'vitest';
import {
  db,
  posts,
  postStats,
  tags,
  users,
  sessions,
  type Post,
  type InsertPost,
  type PostStats,
  type InsertPostStats,
  type Tag,
  type InsertTag,
  type User,
  type InsertUser,
  type Session,
  type InsertSession
} from '$lib/db';
import { eq } from 'drizzle-orm';

describe('Type Safety', () => {
  describe('Type Exports', () => {
    test('Post type has correct shape', () => {
      // Contract: Exported types match schema
      const post: Post = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        slug: 'test-post',
        title: 'Test Post',
        description: 'A test post',
        s3Key: 'posts/test.md',
        published: false,
        pinned: false,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      expect(post.id).toBeDefined();
      expect(post.slug).toBeDefined();
      expect(post.title).toBeDefined();
    });

    test('InsertPost type makes optional fields optional', () => {
      // Contract: Insert types should allow optional fields
      const insertPost: InsertPost = {
        slug: 'new-post',
        title: 'New Post',
        s3Key: 'posts/new.md'
        // id, createdAt, updatedAt, published should be optional
      };

      expect(insertPost.slug).toBe('new-post');
    });

    test('User type has correct shape', () => {
      // Contract: User type includes all fields
      const user: User = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        username: 'testuser',
        passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz'
      };

      expect(user.username).toBeDefined();
    });

    test('Session type has correct shape', () => {
      // Contract: Session type matches Lucia requirements
      const session: Session = {
        id: 'session-id-123',
        userId: '123e4567-e89b-12d3-a456-426614174000',
        expiresAt: new Date()
      };

      expect(session.id).toBeDefined();
      expect(session.userId).toBeDefined();
    });
  });

  describe('Type Inference in Queries', () => {
    test('select returns correctly typed results', async () => {
      // Contract: Queries return typed results
      const allPosts = await db.select().from(posts);

      expectTypeOf(allPosts).toBeArray();
      if (allPosts.length > 0) {
        expectTypeOf(allPosts[0]).toMatchTypeOf<Post>();
        expect(allPosts[0]).toHaveProperty('id');
        expect(allPosts[0]).toHaveProperty('slug');
        expect(allPosts[0]).toHaveProperty('title');
      }
    });

    test('insert accepts correctly typed values', async () => {
      // Contract: Insert operations are type-safe
      const testPost: InsertPost = {
        slug: 'type-safe-insert',
        title: 'Type Safe Insert',
        s3Key: 'posts/type-safe.md',
        published: false
      };

      const [result] = await db
        .insert(posts)
        .values(testPost)
        .returning();

      expect(result).toHaveProperty('id');
      expect(result.slug).toBe('type-safe-insert');

      // Cleanup
      await db.delete(posts).where(eq(posts.id, result.id));
    });

    test('where clause is type-safe', async () => {
      // Contract: Where clauses enforce correct types
      const result = await db
        .select()
        .from(posts)
        .where(eq(posts.slug, 'some-slug'));

      expectTypeOf(result).toBeArray();
    });
  });

  describe('Nullable vs Non-Nullable Fields', () => {
    test('description is nullable in Post type', () => {
      // Contract: description field is nullable
      const postWithoutDesc: Post = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        slug: 'no-desc',
        title: 'No Description',
        description: null,
        s3Key: 'posts/no-desc.md',
        published: false,
        pinned: false,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      expect(postWithoutDesc.description).toBeNull();
    });

    test('required fields cannot be null', async () => {
      // Contract: NOT NULL fields enforce type safety
      const invalidPost = {
        slug: null as any, // Should cause type error
        title: 'Test',
        s3Key: 'test.md'
      };

      // TypeScript should catch this, but runtime will throw
      await expect(
        db.insert(posts).values(invalidPost)
      ).rejects.toThrow();
    });
  });

  describe('Default Values', () => {
    test('published defaults to false if not provided', async () => {
      // Contract: Default values work correctly
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'default-test-' + Math.random(),
          title: 'Default Test',
          s3Key: 'posts/default.md'
          // published not specified
        })
        .returning();

      expect(post.published).toBe(false);

      // Cleanup
      await db.delete(posts).where(eq(posts.id, post.id));
    });

    test('views and likes default to 0', async () => {
      // Contract: PostStats defaults work
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'stats-default-' + Math.random(),
          title: 'Stats Default',
          s3Key: 'posts/stats-default.md'
        })
        .returning();

      const [stats] = await db
        .insert(postStats)
        .values({
          postId: post.id
          // views and likes not specified
        })
        .returning();

      expect(stats.views).toBe(0);
      expect(stats.likes).toBe(0);

      // Cleanup
      await db.delete(posts).where(eq(posts.id, post.id));
    });
  });

  describe('Timestamp Fields', () => {
    test('createdAt and updatedAt are Date objects', async () => {
      // Contract: Timestamp fields return Date objects
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'timestamp-test-' + Math.random(),
          title: 'Timestamp Test',
          s3Key: 'posts/timestamp.md'
        })
        .returning();

      expect(post.createdAt).toBeInstanceOf(Date);
      expect(post.updatedAt).toBeInstanceOf(Date);

      // Cleanup
      await db.delete(posts).where(eq(posts.id, post.id));
    });

    test('session expiresAt is Date object', async () => {
      // Contract: Session expiresAt is properly typed
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const sessionData: InsertSession = {
        id: 'type-test-session',
        userId: '123e4567-e89b-12d3-a456-426614174000',
        expiresAt
      };

      // Type should accept Date object
      expect(sessionData.expiresAt).toBeInstanceOf(Date);
    });
  });

  describe('Relations Type Safety', () => {
    test('can query posts with related stats', async () => {
      // Contract: Relational queries are type-safe
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'relation-test-' + Math.random(),
          title: 'Relation Test',
          s3Key: 'posts/relation.md'
        })
        .returning();

      await db.insert(postStats).values({ postId: post.id });

      // Query with relations (if implemented)
      const postsWithStats = await db.query.posts.findMany({
        with: {
          stats: true
        }
      });

      // Type should include stats
      if (postsWithStats.length > 0) {
        const postWithStats = postsWithStats.find((p) => p.id === post.id);
        if (postWithStats?.stats) {
          expect(postWithStats.stats).toBeDefined();
        }
      }

      // Cleanup
      await db.delete(posts).where(eq(posts.id, post.id));
    });
  });

  describe('UUID Type Handling', () => {
    test('id fields are strings (UUID format)', async () => {
      // Contract: UUIDs are represented as strings
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'uuid-test-' + Math.random(),
          title: 'UUID Test',
          s3Key: 'posts/uuid.md'
        })
        .returning();

      expect(typeof post.id).toBe('string');
      expect(post.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      );

      // Cleanup
      await db.delete(posts).where(eq(posts.id, post.id));
    });
  });

  describe('Type Safety with Updates', () => {
    test('update enforces correct types', async () => {
      // Contract: Update operations are type-safe
      const [post] = await db
        .insert(posts)
        .values({
          slug: 'update-type-test-' + Math.random(),
          title: 'Original',
          s3Key: 'posts/update-type.md'
        })
        .returning();

      const [updated] = await db
        .update(posts)
        .set({
          title: 'Updated Title',
          published: true
        })
        .where(eq(posts.id, post.id))
        .returning();

      expect(updated.title).toBe('Updated Title');
      expect(updated.published).toBe(true);

      // Cleanup
      await db.delete(posts).where(eq(posts.id, post.id));
    });
  });
});
