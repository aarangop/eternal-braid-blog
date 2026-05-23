# Roadmap: Database Setup

## Step 1: Install Dependencies and Configure Drizzle

**Done when:**
- `drizzle-orm`, `drizzle-kit`, `postgres`, and `@neondatabase/serverless` are installed
- `drizzle.config.ts` is created with Neon connection and migration path
- `DATABASE_URL` is added to `.env.example` with placeholder

## Step 2: Define Core Content Tables Schema

**Done when:**
- `src/lib/db/schema.ts` exports `posts`, `postStats`, `tags`, and `postTags` tables
- All tables have correct column types, defaults, constraints, and indexes
- TypeScript types are exported for inserts and selects (`InsertPost`, `Post`, etc.)
- Foreign keys with `ON DELETE CASCADE` are properly configured
- Composite primary key is defined on `postTags` junction table

## Step 3: Define Auth Tables Schema

**Done when:**
- `users` table is defined with id, username, password_hash
- `sessions` table is defined with Lucia-compatible schema (id, user_id, expires_at)
- Foreign key from sessions to users has `ON DELETE CASCADE`
- Unique index exists on `users.username`

## Step 4: Create Database Client

**Done when:**
- `src/lib/db/index.ts` exports configured Drizzle client as `db`
- Neon serverless connection is initialized with `DATABASE_URL`
- All table schemas are exported for use in queries
- Type inference works correctly in consuming code

## Step 5: Implement Migration System

**Done when:**
- `npx drizzle-kit generate` creates migration files in `drizzle/migrations/`
- `npx drizzle-kit migrate` applies migrations to Neon database
- `npx drizzle-kit studio` opens Drizzle Studio for database inspection
- Migration commands are documented in README or package.json scripts

## Step 6: Create Seed Script

**Done when:**
- `src/lib/db/seed.ts` creates initial admin user if none exists
- Password is hashed using bcrypt with appropriate salt rounds
- Seed script is idempotent (safe to run multiple times)
- `db:seed` npm script executes the seed file
- Seed credentials are documented (username: admin, password configurable via env)

## Step 7: Write Schema Validation Tests

**Done when:**
- Tests verify all tables exist with correct columns
- Tests verify unique constraints (slug, username, tag name)
- Tests verify default values (published = false, views = 0, etc.)
- Tests verify timestamp fields auto-populate
- Tests verify UUID generation via gen_random_uuid()

## Step 8: Write CRUD Operation Tests

**Done when:**
- Tests cover insert, select, update, delete for each table
- Tests verify returned types match schema definitions
- Tests verify RETURNING clause works on insert/update
- Tests use transactions for cleanup (rollback after each test)

## Step 9: Write Foreign Key and Constraint Tests

**Done when:**
- Tests verify `ON DELETE CASCADE` works (deleting post deletes stats and tags)
- Tests verify unique constraints prevent duplicate slugs, usernames, tags
- Tests verify foreign key constraints prevent orphaned records
- Tests verify composite primary key on post_tags prevents duplicate entries

## Step 10: Update Documentation

**Done when:**
- README includes database setup instructions
- `.env.example` documents DATABASE_URL format
- Database schema is documented in CLAUDE.md or a dedicated SCHEMA.md
- Migration workflow is documented (generate, migrate, rollback if needed)
