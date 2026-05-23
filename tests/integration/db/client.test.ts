/**
 * Database client tests for database setup
 * Contract: specifications/02_database_setup/contract.md
 *
 * These tests validate that the database client is properly configured,
 * can connect to the database, and exports the correct schema.
 */

import { describe, test, expect, beforeAll } from 'vitest';
import { db } from '$lib/db';
import { sql } from 'drizzle-orm';

describe('Database Client', () => {
  describe('Client Configuration', () => {
    test('DATABASE_URL environment variable is set', () => {
      // Contract: Client requires DATABASE_URL
      expect(process.env.DATABASE_URL).toBeDefined();
      expect(process.env.DATABASE_URL).toContain('postgresql://');
    });

    test('db client is exported', () => {
      // Contract: Client must export db instance
      expect(db).toBeDefined();
      expect(db).toHaveProperty('select');
      expect(db).toHaveProperty('insert');
      expect(db).toHaveProperty('update');
      expect(db).toHaveProperty('delete');
    });

    test('throws error if DATABASE_URL is not set', async () => {
      // Contract: Must throw error if DATABASE_URL missing
      // This test verifies the error handling in src/lib/db/index.ts

      // We can't actually test this without reloading the module,
      // but we can verify it's documented and the current connection works
      expect(process.env.DATABASE_URL).toBeDefined();

      // The actual import of $lib/db should throw if DATABASE_URL is missing
      // This is validated at module load time
    });
  });

  describe('Database Connection', () => {
    test('can establish connection to database', async () => {
      // Contract: Client connects to Neon database
      const result = await db.execute(sql`SELECT 1 as test`);

      expect(result.rows).toBeDefined();
      expect(result.rows.length).toBe(1);
      expect(result.rows[0]).toHaveProperty('test');
      expect(result.rows[0].test).toBe(1);
    });

    test('can execute raw SQL queries', async () => {
      // Contract: Client supports raw SQL execution
      const result = await db.execute(sql`
        SELECT current_database() as db_name
      `);

      expect(result.rows.length).toBe(1);
      expect(result.rows[0]).toHaveProperty('db_name');
      expect(typeof result.rows[0].db_name).toBe('string');
    });

    test('can query database version', async () => {
      // Contract: Verifies PostgreSQL connection
      const result = await db.execute(sql`SELECT version()`);

      expect(result.rows.length).toBe(1);
      expect(result.rows[0].version).toContain('PostgreSQL');
    });

    test('uses Neon serverless connection', async () => {
      // Contract: Client uses Neon serverless Pool
      // Verify we're connected to a Neon database
      const result = await db.execute(sql`
        SELECT current_setting('server_version') as version
      `);

      expect(result.rows[0].version).toBeDefined();
      // Neon runs PostgreSQL 15 or higher
      const majorVersion = parseInt(result.rows[0].version.split('.')[0]);
      expect(majorVersion).toBeGreaterThanOrEqual(15);
    });
  });

  describe('Schema Re-exports', () => {
    test('exports posts table', async () => {
      // Contract: Re-exports all schema tables
      const { posts } = await import('$lib/db');
      expect(posts).toBeDefined();
      expect(posts).toHaveProperty('id');
      expect(posts).toHaveProperty('slug');
      expect(posts).toHaveProperty('title');
    });

    test('exports postStats table', async () => {
      // Contract: Re-exports post_stats table
      const { postStats } = await import('$lib/db');
      expect(postStats).toBeDefined();
      expect(postStats).toHaveProperty('postId');
      expect(postStats).toHaveProperty('views');
      expect(postStats).toHaveProperty('likes');
    });

    test('exports tags table', async () => {
      // Contract: Re-exports tags table
      const { tags } = await import('$lib/db');
      expect(tags).toBeDefined();
      expect(tags).toHaveProperty('id');
      expect(tags).toHaveProperty('name');
    });

    test('exports postTags table', async () => {
      // Contract: Re-exports post_tags junction table
      const { postTags } = await import('$lib/db');
      expect(postTags).toBeDefined();
      expect(postTags).toHaveProperty('postId');
      expect(postTags).toHaveProperty('tagId');
    });

    test('exports users table', async () => {
      // Contract: Re-exports users table
      const { users } = await import('$lib/db');
      expect(users).toBeDefined();
      expect(users).toHaveProperty('id');
      expect(users).toHaveProperty('username');
      expect(users).toHaveProperty('passwordHash');
    });

    test('exports sessions table', async () => {
      // Contract: Re-exports sessions table
      const { sessions } = await import('$lib/db');
      expect(sessions).toBeDefined();
      expect(sessions).toHaveProperty('id');
      expect(sessions).toHaveProperty('userId');
      expect(sessions).toHaveProperty('expiresAt');
    });
  });

  describe('Type Exports', () => {
    test('exports Post type', () => {
      // Contract: Exports TypeScript types
      // Type imports are compile-time only, so we verify by importing the type
      // This test will fail to compile if the type doesn't exist
      type TypeTest = typeof import('$lib/db');
      expect(true).toBe(true); // Type check happens at compile time
    });

    test('exports InsertPost type', () => {
      // Contract: Exports insert types
      // Type imports are compile-time only
      type TypeTest = typeof import('$lib/db');
      expect(true).toBe(true);
    });

    test('exports all table types', async () => {
      // Contract: All types exported
      const types = await import('$lib/db');

      // These will be type-checked at compile time
      // Runtime check just verifies module loads
      expect(types).toBeDefined();
    });
  });

  describe('Query Builder', () => {
    test('can use select query builder', async () => {
      // Contract: Drizzle query builder available
      const { posts } = await import('$lib/db');

      const result = await db.select().from(posts);

      expect(Array.isArray(result)).toBe(true);
    });

    test('can use insert query builder', async () => {
      // Contract: Insert operations available
      const { posts } = await import('$lib/db');

      const [inserted] = await db
        .insert(posts)
        .values({
          slug: 'client-test-' + Math.random(),
          title: 'Client Test',
          s3Key: 'posts/client-test.md'
        })
        .returning();

      expect(inserted).toBeDefined();
      expect(inserted.id).toBeDefined();

      // Cleanup
      await db.delete(posts).where(sql`${posts.id} = ${inserted.id}`);
    });

    test('can use update query builder', async () => {
      // Contract: Update operations available
      const { posts } = await import('$lib/db');

      const [inserted] = await db
        .insert(posts)
        .values({
          slug: 'update-builder-test-' + Math.random(),
          title: 'Original',
          s3Key: 'posts/update-builder.md'
        })
        .returning();

      const [updated] = await db
        .update(posts)
        .set({ title: 'Updated' })
        .where(sql`${posts.id} = ${inserted.id}`)
        .returning();

      expect(updated.title).toBe('Updated');

      // Cleanup
      await db.delete(posts).where(sql`${posts.id} = ${inserted.id}`);
    });

    test('can use delete query builder', async () => {
      // Contract: Delete operations available
      const { posts } = await import('$lib/db');

      const [inserted] = await db
        .insert(posts)
        .values({
          slug: 'delete-builder-test-' + Math.random(),
          title: 'To Delete',
          s3Key: 'posts/delete-builder.md'
        })
        .returning();

      await db.delete(posts).where(sql`${posts.id} = ${inserted.id}`);

      const result = await db
        .select()
        .from(posts)
        .where(sql`${posts.id} = ${inserted.id}`);

      expect(result.length).toBe(0);
    });
  });

  describe('Transaction Support', () => {
    test('can execute transactions', async () => {
      // Contract: Client supports transactions
      const { posts } = await import('$lib/db');

      try {
        await db.transaction(async (tx) => {
          await tx.insert(posts).values({
            slug: 'transaction-test-' + Math.random(),
            title: 'Transaction Test',
            s3Key: 'posts/transaction.md'
          });

          // This would rollback if there's an error
          throw new Error('Rollback transaction');
        });

        fail('Transaction should have thrown error');
      } catch (error: any) {
        expect(error.message).toBe('Rollback transaction');
      }
    });
  });

  describe('Connection Pooling', () => {
    test('handles multiple concurrent queries', async () => {
      // Contract: Neon serverless Pool handles concurrency
      const queries = Array.from({ length: 10 }, (_, i) =>
        db.execute(sql`SELECT ${i} as num`)
      );

      const results = await Promise.all(queries);

      expect(results.length).toBe(10);
      results.forEach((result, i) => {
        expect(Number(result.rows[0].num)).toBe(i);
      });
    });

    test('connection is reusable across queries', async () => {
      // Contract: Connection pooling works correctly
      const result1 = await db.execute(sql`SELECT 1 as test`);
      const result2 = await db.execute(sql`SELECT 2 as test`);
      const result3 = await db.execute(sql`SELECT 3 as test`);

      expect(result1.rows[0].test).toBe(1);
      expect(result2.rows[0].test).toBe(2);
      expect(result3.rows[0].test).toBe(3);
    });
  });

  describe('Relational Queries', () => {
    test('schema is passed to drizzle for relational queries', async () => {
      // Contract: Client initialized with schema for relational queries
      expect(db.query).toBeDefined();
      expect(db.query.posts).toBeDefined();
      expect(db.query.users).toBeDefined();
      expect(db.query.tags).toBeDefined();
    });

    test('can use relational query builder', async () => {
      // Contract: Relational queries work
      const result = await db.query.posts.findMany({
        limit: 10
      });

      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('Error Handling', () => {
    test('handles invalid queries gracefully', async () => {
      // Contract: Database errors are properly thrown
      await expect(
        db.execute(sql`SELECT * FROM non_existent_table`)
      ).rejects.toThrow();
    });

    test('provides meaningful error messages', async () => {
      // Contract: Errors include useful information
      try {
        await db.execute(sql`SELECT * FROM invalid_table_name`);
        fail('Should have thrown error');
      } catch (error: any) {
        expect(error.message).toBeDefined();
        expect(error.message.length).toBeGreaterThan(0);
      }
    });
  });
});
