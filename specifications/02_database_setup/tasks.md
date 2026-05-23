# Tasks: Database Setup

This checklist follows TDD order: write tests first (red), then implement (green), then verify.

## Setup and Configuration

- [ ] Install dependencies (drizzle-orm, drizzle-kit, @neondatabase/serverless, bcrypt, tsx)
- [ ] Create `drizzle.config.ts` with Neon configuration
- [ ] Add `DATABASE_URL` to `.env.example`
- [ ] Add database scripts to `package.json` (db:generate, db:migrate, db:studio, db:seed)
- [ ] Create `drizzle/migrations/.gitkeep` directory

## Schema Definition

- [ ] Write tests for posts table schema validation (red phase)
- [ ] Define posts table in `src/lib/db/schema.ts` (green phase)
- [ ] Verify posts schema tests pass

- [ ] Write tests for post_stats table schema validation (red phase)
- [ ] Define post_stats table in `src/lib/db/schema.ts` (green phase)
- [ ] Verify post_stats schema tests pass

- [ ] Write tests for tags table schema validation (red phase)
- [ ] Define tags table in `src/lib/db/schema.ts` (green phase)
- [ ] Verify tags schema tests pass

- [ ] Write tests for post_tags table schema validation (red phase)
- [ ] Define post_tags table in `src/lib/db/schema.ts` (green phase)
- [ ] Verify post_tags schema tests pass

- [ ] Write tests for users table schema validation (red phase)
- [ ] Define users table in `src/lib/db/schema.ts` (green phase)
- [ ] Verify users schema tests pass

- [ ] Write tests for sessions table schema validation (red phase)
- [ ] Define sessions table in `src/lib/db/schema.ts` (green phase)
- [ ] Verify sessions schema tests pass

- [ ] Define relations for all tables in `src/lib/db/schema.ts`
- [ ] Export TypeScript types for all tables (Post, InsertPost, etc.)

## Database Client

- [ ] Write tests for database client initialization (red phase)
- [ ] Create `src/lib/db/index.ts` with Neon connection and Drizzle client (green phase)
- [ ] Verify database client tests pass

## CRUD Operations

- [ ] Write tests for inserting and selecting posts (red phase)
- [ ] Implement database client exports (green phase)
- [ ] Verify insert/select post tests pass

- [ ] Write tests for updating posts (red phase)
- [ ] Verify update tests pass with existing implementation

- [ ] Write tests for deleting posts (red phase)
- [ ] Verify delete tests pass with existing implementation

- [ ] Write tests for post_stats CRUD operations (red phase)
- [ ] Verify post_stats CRUD tests pass

- [ ] Write tests for incrementing views and likes (red phase)
- [ ] Verify increment tests pass

- [ ] Write tests for tags CRUD operations (red phase)
- [ ] Verify tags CRUD tests pass

- [ ] Write tests for post_tags associations (red phase)
- [ ] Verify post_tags tests pass

- [ ] Write tests for users CRUD with bcrypt (red phase)
- [ ] Verify users CRUD tests pass

- [ ] Write tests for sessions CRUD (red phase)
- [ ] Verify sessions CRUD tests pass

## Foreign Key Constraints

- [ ] Write test for post deletion cascading to post_stats (red phase)
- [ ] Verify cascade test passes (schema already has ON DELETE CASCADE)

- [ ] Write test for post deletion cascading to post_tags (red phase)
- [ ] Verify cascade test passes

- [ ] Write test for tag deletion cascading to post_tags (red phase)
- [ ] Verify cascade test passes

- [ ] Write test for user deletion cascading to sessions (red phase)
- [ ] Verify cascade test passes

## Unique Constraints

- [ ] Write test for duplicate slug rejection (red phase)
- [ ] Verify unique slug test passes (schema has unique constraint)

- [ ] Write test for duplicate username rejection (red phase)
- [ ] Verify unique username test passes

- [ ] Write test for duplicate tag name rejection (red phase)
- [ ] Verify unique tag name test passes

- [ ] Write test for duplicate post_tag rejection (red phase)
- [ ] Verify composite primary key test passes

## Foreign Key Violations

- [ ] Write test for orphaned post_stats insertion failure (red phase)
- [ ] Verify foreign key constraint test passes

- [ ] Write test for orphaned session insertion failure (red phase)
- [ ] Verify foreign key constraint test passes

## Migration System

- [ ] Write test for migration generation (red phase)
- [ ] Generate initial migration with `npx drizzle-kit generate` (green phase)
- [ ] Verify migration generation test passes

- [ ] Write test for migration application (red phase)
- [ ] Apply migrations with `npx drizzle-kit migrate` (green phase)
- [ ] Verify migration application test passes

## Seed Script

- [ ] Write test for seed script creating admin user (red phase)
- [ ] Create `src/lib/db/seed.ts` with bcrypt password hashing (green phase)
- [ ] Verify seed script test passes

- [ ] Write test for seed script idempotency (red phase)
- [ ] Add existence check to seed script (green phase)
- [ ] Verify idempotency test passes

## Documentation

- [ ] Update README with database setup instructions
- [ ] Document migration workflow (generate, migrate, rollback)
- [ ] Document seed script usage and default credentials
- [ ] Add DATABASE_URL format to .env.example with example connection string

## Final Verification

- [ ] Run all database tests: `npm run test:integration`
- [ ] Verify type inference works in sample queries
- [ ] Run `npx drizzle-kit studio` to inspect database schema
- [ ] Verify all tests pass: `npm test`
- [ ] Verify no TypeScript errors: `npm run check`
- [ ] Mark specification as frozen
