/**
 * Schema validation tests for database setup
 * Contract: specifications/02_database_setup/contract.md
 *
 * These tests validate that the database schema matches the contract specifications
 * by querying information_schema to verify table structures, constraints, and defaults.
 */

import { describe, test, expect, beforeAll } from 'vitest';
import { db } from '$lib/db';
import { sql } from 'drizzle-orm';

describe('Database Schema Validation', () => {
  beforeAll(async () => {
    // Verify database connection is established
    await db.execute(sql`SELECT 1`);
  });

  describe('posts table', () => {
    test('has correct schema', async () => {
      // Contract: posts table with all specified columns and constraints
      const columns = await db.execute(sql`
        SELECT
          column_name,
          data_type,
          is_nullable,
          column_default
        FROM information_schema.columns
        WHERE table_name = 'posts'
        ORDER BY ordinal_position
      `);

      const columnMap = new Map(
        columns.rows.map((row: any) => [row.column_name, row])
      );

      // Verify all required columns exist
      expect(columnMap.has('id')).toBe(true);
      expect(columnMap.has('slug')).toBe(true);
      expect(columnMap.has('title')).toBe(true);
      expect(columnMap.has('description')).toBe(true);
      expect(columnMap.has('s3_key')).toBe(true);
      expect(columnMap.has('published')).toBe(true);
      expect(columnMap.has('created_at')).toBe(true);
      expect(columnMap.has('updated_at')).toBe(true);

      // Verify column types
      expect(columnMap.get('id')?.data_type).toBe('uuid');
      expect(columnMap.get('slug')?.data_type).toBe('text');
      expect(columnMap.get('title')?.data_type).toBe('text');
      expect(columnMap.get('description')?.data_type).toBe('text');
      expect(columnMap.get('s3_key')?.data_type).toBe('text');
      expect(columnMap.get('published')?.data_type).toBe('boolean');
      expect(columnMap.get('created_at')?.data_type).toBe('timestamp with time zone');
      expect(columnMap.get('updated_at')?.data_type).toBe('timestamp with time zone');

      // Verify NOT NULL constraints
      expect(columnMap.get('id')?.is_nullable).toBe('NO');
      expect(columnMap.get('slug')?.is_nullable).toBe('NO');
      expect(columnMap.get('title')?.is_nullable).toBe('NO');
      expect(columnMap.get('description')?.is_nullable).toBe('YES'); // nullable
      expect(columnMap.get('s3_key')?.is_nullable).toBe('NO');
      expect(columnMap.get('published')?.is_nullable).toBe('NO');
      expect(columnMap.get('created_at')?.is_nullable).toBe('NO');
      expect(columnMap.get('updated_at')?.is_nullable).toBe('NO');

      // Verify default values
      expect(columnMap.get('published')?.column_default).toContain('false');
      expect(columnMap.get('created_at')?.column_default).toBeTruthy();
      expect(columnMap.get('updated_at')?.column_default).toBeTruthy();
    });

    test('has unique constraint on slug', async () => {
      // Contract: slug must have unique constraint
      const constraints = await db.execute(sql`
        SELECT constraint_name, constraint_type
        FROM information_schema.table_constraints
        WHERE table_name = 'posts'
          AND constraint_type = 'UNIQUE'
      `);

      const uniqueColumns = await db.execute(sql`
        SELECT column_name
        FROM information_schema.constraint_column_usage
        WHERE table_name = 'posts'
          AND constraint_name IN (
            SELECT constraint_name
            FROM information_schema.table_constraints
            WHERE table_name = 'posts' AND constraint_type = 'UNIQUE'
          )
      `);

      const columns = uniqueColumns.rows.map((row: any) => row.column_name);
      expect(columns).toContain('slug');
    });
  });

  describe('post_stats table', () => {
    test('has correct schema', async () => {
      // Contract: post_stats table with post_id PK, views and likes
      const columns = await db.execute(sql`
        SELECT
          column_name,
          data_type,
          is_nullable,
          column_default
        FROM information_schema.columns
        WHERE table_name = 'post_stats'
        ORDER BY ordinal_position
      `);

      const columnMap = new Map(
        columns.rows.map((row: any) => [row.column_name, row])
      );

      // Verify columns
      expect(columnMap.has('post_id')).toBe(true);
      expect(columnMap.has('views')).toBe(true);
      expect(columnMap.has('likes')).toBe(true);

      // Verify types
      expect(columnMap.get('post_id')?.data_type).toBe('uuid');
      expect(columnMap.get('views')?.data_type).toBe('integer');
      expect(columnMap.get('likes')?.data_type).toBe('integer');

      // Verify NOT NULL constraints
      expect(columnMap.get('post_id')?.is_nullable).toBe('NO');
      expect(columnMap.get('views')?.is_nullable).toBe('NO');
      expect(columnMap.get('likes')?.is_nullable).toBe('NO');

      // Verify defaults
      expect(columnMap.get('views')?.column_default).toContain('0');
      expect(columnMap.get('likes')?.column_default).toContain('0');
    });

    test('has foreign key to posts with ON DELETE CASCADE', async () => {
      // Contract: post_id references posts.id with ON DELETE CASCADE
      const foreignKeys = await db.execute(sql`
        SELECT
          tc.constraint_name,
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name,
          rc.delete_rule
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
        JOIN information_schema.referential_constraints AS rc
          ON rc.constraint_name = tc.constraint_name
        WHERE tc.table_name = 'post_stats'
          AND tc.constraint_type = 'FOREIGN KEY'
      `);

      expect(foreignKeys.rows.length).toBeGreaterThan(0);
      const fk = foreignKeys.rows[0];
      expect(fk.column_name).toBe('post_id');
      expect(fk.foreign_table_name).toBe('posts');
      expect(fk.foreign_column_name).toBe('id');
      expect(fk.delete_rule).toBe('CASCADE');
    });
  });

  describe('tags table', () => {
    test('has correct schema', async () => {
      // Contract: tags table with id and name
      const columns = await db.execute(sql`
        SELECT
          column_name,
          data_type,
          is_nullable
        FROM information_schema.columns
        WHERE table_name = 'tags'
        ORDER BY ordinal_position
      `);

      const columnMap = new Map(
        columns.rows.map((row: any) => [row.column_name, row])
      );

      expect(columnMap.has('id')).toBe(true);
      expect(columnMap.has('name')).toBe(true);

      expect(columnMap.get('id')?.data_type).toBe('uuid');
      expect(columnMap.get('name')?.data_type).toBe('text');

      expect(columnMap.get('id')?.is_nullable).toBe('NO');
      expect(columnMap.get('name')?.is_nullable).toBe('NO');
    });

    test('has unique constraint on name', async () => {
      // Contract: tag name must be unique
      const uniqueColumns = await db.execute(sql`
        SELECT column_name
        FROM information_schema.constraint_column_usage
        WHERE table_name = 'tags'
          AND constraint_name IN (
            SELECT constraint_name
            FROM information_schema.table_constraints
            WHERE table_name = 'tags' AND constraint_type = 'UNIQUE'
          )
      `);

      const columns = uniqueColumns.rows.map((row: any) => row.column_name);
      expect(columns).toContain('name');
    });
  });

  describe('post_tags table', () => {
    test('has correct schema', async () => {
      // Contract: post_tags junction table with composite primary key
      const columns = await db.execute(sql`
        SELECT
          column_name,
          data_type,
          is_nullable
        FROM information_schema.columns
        WHERE table_name = 'post_tags'
        ORDER BY ordinal_position
      `);

      const columnMap = new Map(
        columns.rows.map((row: any) => [row.column_name, row])
      );

      expect(columnMap.has('post_id')).toBe(true);
      expect(columnMap.has('tag_id')).toBe(true);

      expect(columnMap.get('post_id')?.data_type).toBe('uuid');
      expect(columnMap.get('tag_id')?.data_type).toBe('uuid');

      expect(columnMap.get('post_id')?.is_nullable).toBe('NO');
      expect(columnMap.get('tag_id')?.is_nullable).toBe('NO');
    });

    test('has composite primary key on (post_id, tag_id)', async () => {
      // Contract: composite PK on both columns
      const pkColumns = await db.execute(sql`
        SELECT column_name
        FROM information_schema.key_column_usage
        WHERE table_name = 'post_tags'
          AND constraint_name IN (
            SELECT constraint_name
            FROM information_schema.table_constraints
            WHERE table_name = 'post_tags' AND constraint_type = 'PRIMARY KEY'
          )
        ORDER BY ordinal_position
      `);

      const columns = pkColumns.rows.map((row: any) => row.column_name);
      expect(columns).toContain('post_id');
      expect(columns).toContain('tag_id');
      expect(columns.length).toBe(2);
    });

    test('has foreign keys with ON DELETE CASCADE', async () => {
      // Contract: both FKs cascade on delete
      const foreignKeys = await db.execute(sql`
        SELECT
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name,
          rc.delete_rule
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
        JOIN information_schema.referential_constraints AS rc
          ON rc.constraint_name = tc.constraint_name
        WHERE tc.table_name = 'post_tags'
          AND tc.constraint_type = 'FOREIGN KEY'
      `);

      expect(foreignKeys.rows.length).toBe(2);

      const postFk = foreignKeys.rows.find((row: any) => row.column_name === 'post_id');
      expect(postFk).toBeDefined();
      expect(postFk.foreign_table_name).toBe('posts');
      expect(postFk.delete_rule).toBe('CASCADE');

      const tagFk = foreignKeys.rows.find((row: any) => row.column_name === 'tag_id');
      expect(tagFk).toBeDefined();
      expect(tagFk.foreign_table_name).toBe('tags');
      expect(tagFk.delete_rule).toBe('CASCADE');
    });
  });

  describe('users table', () => {
    test('has correct schema', async () => {
      // Contract: users table for admin authentication
      const columns = await db.execute(sql`
        SELECT
          column_name,
          data_type,
          is_nullable
        FROM information_schema.columns
        WHERE table_name = 'users'
        ORDER BY ordinal_position
      `);

      const columnMap = new Map(
        columns.rows.map((row: any) => [row.column_name, row])
      );

      expect(columnMap.has('id')).toBe(true);
      expect(columnMap.has('username')).toBe(true);
      expect(columnMap.has('password_hash')).toBe(true);

      expect(columnMap.get('id')?.data_type).toBe('uuid');
      expect(columnMap.get('username')?.data_type).toBe('text');
      expect(columnMap.get('password_hash')?.data_type).toBe('text');

      expect(columnMap.get('id')?.is_nullable).toBe('NO');
      expect(columnMap.get('username')?.is_nullable).toBe('NO');
      expect(columnMap.get('password_hash')?.is_nullable).toBe('NO');
    });

    test('has unique constraint on username', async () => {
      // Contract: username must be unique
      const uniqueColumns = await db.execute(sql`
        SELECT column_name
        FROM information_schema.constraint_column_usage
        WHERE table_name = 'users'
          AND constraint_name IN (
            SELECT constraint_name
            FROM information_schema.table_constraints
            WHERE table_name = 'users' AND constraint_type = 'UNIQUE'
          )
      `);

      const columns = uniqueColumns.rows.map((row: any) => row.column_name);
      expect(columns).toContain('username');
    });
  });

  describe('sessions table', () => {
    test('has correct schema', async () => {
      // Contract: sessions table for Lucia auth
      const columns = await db.execute(sql`
        SELECT
          column_name,
          data_type,
          is_nullable
        FROM information_schema.columns
        WHERE table_name = 'sessions'
        ORDER BY ordinal_position
      `);

      const columnMap = new Map(
        columns.rows.map((row: any) => [row.column_name, row])
      );

      expect(columnMap.has('id')).toBe(true);
      expect(columnMap.has('user_id')).toBe(true);
      expect(columnMap.has('expires_at')).toBe(true);

      expect(columnMap.get('id')?.data_type).toBe('text');
      expect(columnMap.get('user_id')?.data_type).toBe('uuid');
      expect(columnMap.get('expires_at')?.data_type).toBe('timestamp with time zone');

      expect(columnMap.get('id')?.is_nullable).toBe('NO');
      expect(columnMap.get('user_id')?.is_nullable).toBe('NO');
      expect(columnMap.get('expires_at')?.is_nullable).toBe('NO');
    });

    test('has foreign key to users with ON DELETE CASCADE', async () => {
      // Contract: user_id references users.id with ON DELETE CASCADE
      const foreignKeys = await db.execute(sql`
        SELECT
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name,
          rc.delete_rule
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
        JOIN information_schema.referential_constraints AS rc
          ON rc.constraint_name = tc.constraint_name
        WHERE tc.table_name = 'sessions'
          AND tc.constraint_type = 'FOREIGN KEY'
      `);

      expect(foreignKeys.rows.length).toBeGreaterThan(0);
      const fk = foreignKeys.rows[0];
      expect(fk.column_name).toBe('user_id');
      expect(fk.foreign_table_name).toBe('users');
      expect(fk.foreign_column_name).toBe('id');
      expect(fk.delete_rule).toBe('CASCADE');
    });
  });
});
