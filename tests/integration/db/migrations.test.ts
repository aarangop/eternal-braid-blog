/**
 * Migration tests for database setup
 * Contract: specifications/02_database_setup/contract.md
 *
 * These tests validate that migrations can be generated and applied correctly,
 * and that all tables are created with the proper schema.
 */

import { describe, test, expect, beforeAll } from 'vitest';
import { db } from '$lib/db';
import { sql } from 'drizzle-orm';
import { exec } from 'child_process';
import { promisify } from 'util';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';

const execAsync = promisify(exec);

describe('Database Migrations', () => {
  describe('Migration Generation', () => {
    test('can generate migration from schema', async () => {
      // Contract: drizzle-kit generate creates migration files

      // Run migration generation
      const { stdout, stderr } = await execAsync('npm run db:generate');

      // Should complete without errors
      expect(stderr).not.toContain('Error');

      // Check that migrations directory exists and has files
      const migrationsPath = join(process.cwd(), 'drizzle', 'migrations');
      const files = await readdir(migrationsPath);

      // Should have at least one migration file (.sql)
      const sqlFiles = files.filter((f) => f.endsWith('.sql'));
      expect(sqlFiles.length).toBeGreaterThan(0);
    });

    test('migration file contains CREATE TABLE statements', async () => {
      // Contract: Migration must create all required tables

      const migrationsPath = join(process.cwd(), 'drizzle', 'migrations');
      const files = await readdir(migrationsPath);
      const sqlFiles = files.filter((f) => f.endsWith('.sql'));

      expect(sqlFiles.length).toBeGreaterThan(0);

      // Read the most recent migration file
      const latestMigration = sqlFiles.sort().reverse()[0];
      const migrationContent = await readFile(
        join(migrationsPath, latestMigration),
        'utf-8'
      );

      // Should contain CREATE TABLE for all required tables
      expect(migrationContent).toContain('CREATE TABLE');
      expect(migrationContent.toLowerCase()).toContain('posts');
      expect(migrationContent.toLowerCase()).toContain('post_stats');
      expect(migrationContent.toLowerCase()).toContain('tags');
      expect(migrationContent.toLowerCase()).toContain('post_tags');
      expect(migrationContent.toLowerCase()).toContain('users');
      expect(migrationContent.toLowerCase()).toContain('sessions');
    });

    test('migration file contains foreign key constraints', async () => {
      // Contract: Migrations must include FK constraints

      const migrationsPath = join(process.cwd(), 'drizzle', 'migrations');
      const files = await readdir(migrationsPath);
      const sqlFiles = files.filter((f) => f.endsWith('.sql'));

      const latestMigration = sqlFiles.sort().reverse()[0];
      const migrationContent = await readFile(
        join(migrationsPath, latestMigration),
        'utf-8'
      );

      // Should contain REFERENCES clauses for foreign keys
      expect(migrationContent).toContain('REFERENCES');

      // Should contain CASCADE for delete behavior
      expect(migrationContent.toUpperCase()).toContain('ON DELETE CASCADE');
    });

    test('migration file contains unique constraints', async () => {
      // Contract: Migrations must include unique constraints

      const migrationsPath = join(process.cwd(), 'drizzle', 'migrations');
      const files = await readdir(migrationsPath);
      const sqlFiles = files.filter((f) => f.endsWith('.sql'));

      const latestMigration = sqlFiles.sort().reverse()[0];
      const migrationContent = await readFile(
        join(migrationsPath, latestMigration),
        'utf-8'
      );

      // Should contain UNIQUE constraints
      expect(migrationContent.toUpperCase()).toContain('UNIQUE');
    });
  });

  describe('Migration Application', () => {
    test('can apply migrations to database', async () => {
      // Contract: drizzle-kit migrate applies migrations successfully

      const { stdout, stderr } = await execAsync('npm run db:migrate');

      // Should complete without errors
      expect(stderr).not.toContain('Error');
      expect(stdout.toLowerCase()).toContain('migration') || expect(stdout).toBeTruthy();
    });

    test('all tables exist after migration', async () => {
      // Contract: All six tables must exist in database

      // Query information_schema for all tables
      const result = await db.execute(sql`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_type = 'BASE TABLE'
      `);

      const tableNames = result.rows.map((row: any) => row.table_name);

      expect(tableNames).toContain('posts');
      expect(tableNames).toContain('post_stats');
      expect(tableNames).toContain('tags');
      expect(tableNames).toContain('post_tags');
      expect(tableNames).toContain('users');
      expect(tableNames).toContain('sessions');
    });

    test('migrations are tracked in journal', async () => {
      // Contract: Drizzle tracks applied migrations

      const migrationsPath = join(process.cwd(), 'drizzle', 'migrations');
      const files = await readdir(migrationsPath);

      // Should have meta/_journal.json
      expect(files).toContain('meta');

      const metaPath = join(migrationsPath, 'meta');
      const metaFiles = await readdir(metaPath);
      expect(metaFiles).toContain('_journal.json');

      const journalContent = await readFile(
        join(metaPath, '_journal.json'),
        'utf-8'
      );
      const journal = JSON.parse(journalContent);

      expect(journal.entries).toBeDefined();
      expect(Array.isArray(journal.entries)).toBe(true);
      expect(journal.entries.length).toBeGreaterThan(0);
    });
  });

  describe('Schema Validation After Migration', () => {
    test('posts table matches schema after migration', async () => {
      // Contract: Applied schema must match defined schema

      const result = await db.execute(sql`
        SELECT column_name, data_type
        FROM information_schema.columns
        WHERE table_name = 'posts'
        ORDER BY ordinal_position
      `);

      const columns = result.rows.map((row: any) => row.column_name);

      expect(columns).toContain('id');
      expect(columns).toContain('slug');
      expect(columns).toContain('title');
      expect(columns).toContain('description');
      expect(columns).toContain('s3_key');
      expect(columns).toContain('published');
      expect(columns).toContain('created_at');
      expect(columns).toContain('updated_at');
    });

    test('foreign keys are properly configured after migration', async () => {
      // Contract: FK constraints must be applied

      const result = await db.execute(sql`
        SELECT
          tc.table_name,
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          rc.delete_rule
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
        JOIN information_schema.referential_constraints AS rc
          ON rc.constraint_name = tc.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_schema = 'public'
      `);

      expect(result.rows.length).toBeGreaterThan(0);

      // Check specific foreign keys exist
      const fkMap = new Map(
        result.rows.map((row: any) => [
          `${row.table_name}.${row.column_name}`,
          { foreign_table: row.foreign_table_name, delete_rule: row.delete_rule }
        ])
      );

      expect(fkMap.has('post_stats.post_id')).toBe(true);
      expect(fkMap.get('post_stats.post_id')?.foreign_table).toBe('posts');
      expect(fkMap.get('post_stats.post_id')?.delete_rule).toBe('CASCADE');

      expect(fkMap.has('sessions.user_id')).toBe(true);
      expect(fkMap.get('sessions.user_id')?.foreign_table).toBe('users');
      expect(fkMap.get('sessions.user_id')?.delete_rule).toBe('CASCADE');
    });

    test('unique constraints are properly configured after migration', async () => {
      // Contract: Unique constraints must be applied

      const result = await db.execute(sql`
        SELECT
          tc.table_name,
          kcu.column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        WHERE tc.constraint_type = 'UNIQUE'
          AND tc.table_schema = 'public'
      `);

      const uniqueMap = new Map<string, string[]>();
      for (const row of result.rows as any[]) {
        if (!uniqueMap.has(row.table_name)) {
          uniqueMap.set(row.table_name, []);
        }
        uniqueMap.get(row.table_name)!.push(row.column_name);
      }

      expect(uniqueMap.get('posts')).toContain('slug');
      expect(uniqueMap.get('tags')).toContain('name');
      expect(uniqueMap.get('users')).toContain('username');
    });
  });

  describe('Drizzle Configuration', () => {
    test('drizzle.config.ts exists and is valid', async () => {
      // Contract: Config file must exist at project root

      const configPath = join(process.cwd(), 'drizzle.config.ts');
      const configContent = await readFile(configPath, 'utf-8');

      expect(configContent).toContain('schema');
      expect(configContent).toContain('./src/lib/db/schema.ts');
      expect(configContent).toContain('out');
      expect(configContent).toContain('./drizzle/migrations');
      expect(configContent).toContain('dialect');
      expect(configContent).toContain('postgresql');
      expect(configContent).toContain('DATABASE_URL');
    });
  });

  describe('Type Safety', () => {
    test('schema exports TypeScript types', async () => {
      // Contract: Type exports must be available

      const schemaPath = join(process.cwd(), 'src', 'lib', 'db', 'schema.ts');
      const schemaContent = await readFile(schemaPath, 'utf-8');

      // Should export types
      expect(schemaContent).toContain('export type Post');
      expect(schemaContent).toContain('export type InsertPost');
      expect(schemaContent).toContain('export type PostStats');
      expect(schemaContent).toContain('export type Tag');
      expect(schemaContent).toContain('export type User');
      expect(schemaContent).toContain('export type Session');
    });

    test('db client exports schema', async () => {
      // Contract: DB client must re-export schema

      const dbPath = join(process.cwd(), 'src', 'lib', 'db', 'index.ts');
      const dbContent = await readFile(dbPath, 'utf-8');

      expect(dbContent).toContain('export * from');
      expect(dbContent).toContain('./schema');
    });
  });
});
