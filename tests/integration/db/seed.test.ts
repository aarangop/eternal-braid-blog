/**
 * Seed script tests for database setup
 * Contract: specifications/02_database_setup/contract.md
 *
 * These tests validate that the seed script creates the admin user
 * correctly and is idempotent (safe to run multiple times).
 */

import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { db, users } from '$lib/db';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

describe('Seed Script', () => {
  const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
  let createdAdminId: string | null = null;

  afterEach(async () => {
    // Clean up admin user if created
    if (createdAdminId) {
      await db.delete(users).where(eq(users.id, createdAdminId)).catch(() => {});
      createdAdminId = null;
    } else {
      // Clean up by username if id not tracked
      await db.delete(users).where(eq(users.username, ADMIN_USERNAME)).catch(() => {});
    }
  });

  describe('Initial Seed', () => {
    test('creates admin user with bcrypt hash', async () => {
      // Contract: Seed script creates admin user with hashed password

      // Ensure admin doesn't exist first
      await db.delete(users).where(eq(users.username, ADMIN_USERNAME)).catch(() => {});

      // Run seed script
      const { stdout, stderr } = await execAsync('npm run db:seed');

      // Verify output indicates success
      expect(stdout).toContain('Created admin user');
      expect(stdout).toContain(ADMIN_USERNAME);

      // Query database to verify user exists
      const [adminUser] = await db
        .select()
        .from(users)
        .where(eq(users.username, ADMIN_USERNAME));

      expect(adminUser).toBeDefined();
      expect(adminUser.username).toBe(ADMIN_USERNAME);
      expect(adminUser.passwordHash).toBeDefined();
      expect(adminUser.id).toBeDefined();

      createdAdminId = adminUser.id;

      // Verify password hash is valid bcrypt hash (starts with $2b$ or $2a$)
      expect(adminUser.passwordHash).toMatch(/^\$2[ab]\$/);

      // Verify can compare with default password
      const defaultPassword = process.env.ADMIN_PASSWORD || 'change-me-in-production';
      const isValid = await bcrypt.compare(defaultPassword, adminUser.passwordHash);
      expect(isValid).toBe(true);
    });

    test('seed script uses ADMIN_USERNAME env var', async () => {
      // Contract: Username configurable via ADMIN_USERNAME env var
      const customUsername = 'custom-admin-' + Math.random();

      // Ensure custom admin doesn't exist
      await db.delete(users).where(eq(users.username, customUsername)).catch(() => {});

      // Run seed script with custom username
      const { stdout } = await execAsync(
        `ADMIN_USERNAME=${customUsername} npm run db:seed`
      );

      expect(stdout).toContain('Created admin user');
      expect(stdout).toContain(customUsername);

      // Verify user exists
      const [adminUser] = await db
        .select()
        .from(users)
        .where(eq(users.username, customUsername));

      expect(adminUser).toBeDefined();
      expect(adminUser.username).toBe(customUsername);

      // Clean up custom user
      await db.delete(users).where(eq(users.id, adminUser.id));
    });

    test('seed script uses ADMIN_PASSWORD env var', async () => {
      // Contract: Password configurable via ADMIN_PASSWORD env var
      const customPassword = 'custom-password-' + Math.random();

      // Ensure admin doesn't exist
      await db.delete(users).where(eq(users.username, ADMIN_USERNAME)).catch(() => {});

      // Run seed script with custom password
      await execAsync(
        `ADMIN_PASSWORD=${customPassword} npm run db:seed`
      );

      // Verify password matches custom password
      const [adminUser] = await db
        .select()
        .from(users)
        .where(eq(users.username, ADMIN_USERNAME));

      expect(adminUser).toBeDefined();
      createdAdminId = adminUser.id;

      const isValid = await bcrypt.compare(customPassword, adminUser.passwordHash);
      expect(isValid).toBe(true);

      // Verify default password doesn't work
      const isDefaultValid = await bcrypt.compare(
        'change-me-in-production',
        adminUser.passwordHash
      );
      expect(isDefaultValid).toBe(false);
    });
  });

  describe('Idempotency', () => {
    test('running seed twice does not create duplicate users', async () => {
      // Contract: Seed script is idempotent

      // Ensure clean state
      await db.delete(users).where(eq(users.username, ADMIN_USERNAME)).catch(() => {});

      // Run seed script first time
      const { stdout: stdout1 } = await execAsync('npm run db:seed');
      expect(stdout1).toContain('Created admin user');

      // Get the created user
      const [user1] = await db
        .select()
        .from(users)
        .where(eq(users.username, ADMIN_USERNAME));

      createdAdminId = user1.id;

      // Run seed script second time
      const { stdout: stdout2 } = await execAsync('npm run db:seed');
      expect(stdout2).toContain('already exists');
      expect(stdout2).toContain('Skipping seed');

      // Verify only one admin user exists
      const allAdmins = await db
        .select()
        .from(users)
        .where(eq(users.username, ADMIN_USERNAME));

      expect(allAdmins.length).toBe(1);
      expect(allAdmins[0].id).toBe(user1.id);
    });

    test('seed script exits with code 0 on success', async () => {
      // Contract: Exit with code 0 on success
      await db.delete(users).where(eq(users.username, ADMIN_USERNAME)).catch(() => {});

      try {
        await execAsync('npm run db:seed');
        // If we get here, exit code was 0
        expect(true).toBe(true);

        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.username, ADMIN_USERNAME));
        createdAdminId = user?.id || null;
      } catch (error: any) {
        // If exec throws, it means non-zero exit code
        fail(`Seed script should exit with code 0, got: ${error.code}`);
      }
    });

    test('seed script logs success message', async () => {
      // Contract: Must log success clearly
      await db.delete(users).where(eq(users.username, ADMIN_USERNAME)).catch(() => {});

      const { stdout } = await execAsync('npm run db:seed');

      expect(stdout).toContain('Starting database seed');
      expect(stdout).toContain('Created admin user');
      expect(stdout).toContain('Seed complete');

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.username, ADMIN_USERNAME));
      createdAdminId = user?.id || null;
    });
  });

  describe('Password Hashing', () => {
    test('uses bcrypt with 10 salt rounds', async () => {
      // Contract: Must use bcrypt with 10 salt rounds
      await db.delete(users).where(eq(users.username, ADMIN_USERNAME)).catch(() => {});

      await execAsync('npm run db:seed');

      const [adminUser] = await db
        .select()
        .from(users)
        .where(eq(users.username, ADMIN_USERNAME));

      createdAdminId = adminUser.id;

      // Bcrypt hash format: $2a$10$... or $2b$10$...
      // The "10" after second $ is the cost factor (salt rounds)
      const hashParts = adminUser.passwordHash.split('$');
      expect(hashParts[2]).toBe('10'); // 10 rounds
    });

    test('generates different hashes for same password', async () => {
      // Contract: Bcrypt should generate unique salts
      const password = 'test-password';

      const hash1 = await bcrypt.hash(password, 10);
      const hash2 = await bcrypt.hash(password, 10);

      // Hashes should be different due to different salts
      expect(hash1).not.toBe(hash2);

      // But both should verify against the same password
      expect(await bcrypt.compare(password, hash1)).toBe(true);
      expect(await bcrypt.compare(password, hash2)).toBe(true);
    });
  });

  describe('RETURNING Clause', () => {
    test('seed script uses RETURNING to get created user', async () => {
      // Contract: Must use RETURNING clause for insert
      await db.delete(users).where(eq(users.username, ADMIN_USERNAME)).catch(() => {});

      const { stdout } = await execAsync('npm run db:seed');

      // Output should show user ID (which requires RETURNING)
      expect(stdout).toMatch(/id:\s+[0-9a-f-]{36}/i);

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.username, ADMIN_USERNAME));
      createdAdminId = user?.id || null;
    });
  });

  describe('Error Handling', () => {
    test('seed script handles database connection errors', async () => {
      // Contract: Exit with code 1 on failure

      // Run seed with invalid DATABASE_URL
      try {
        await execAsync(
          'DATABASE_URL=postgresql://invalid:invalid@invalid/invalid npm run db:seed'
        );
        fail('Should have thrown error for invalid database URL');
      } catch (error: any) {
        expect(error.code).not.toBe(0);
        expect(error.stderr || error.stdout).toContain('Seed failed');
      }
    });
  });
});
