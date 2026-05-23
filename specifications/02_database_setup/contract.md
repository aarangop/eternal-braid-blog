# Contract: Database Setup

## Dependencies

```json
{
  "dependencies": {
    "drizzle-orm": "^0.36.0",
    "@neondatabase/serverless": "^0.10.0"
  },
  "devDependencies": {
    "drizzle-kit": "^0.28.0",
    "bcrypt": "^5.1.1",
    "@types/bcrypt": "^5.0.2"
  }
}
```

## Configuration Files

### `drizzle.config.ts`

Located at project root.

```typescript
import type { Config } from 'drizzle-kit';

export default {
  schema: './src/lib/db/schema.ts',
  out: './drizzle/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!
  }
} satisfies Config;
```

**Validation:**
- Must export Config object
- `schema` points to `./src/lib/db/schema.ts`
- `out` points to `./drizzle/migrations`
- `dialect` is `'postgresql'`
- `dbCredentials.url` reads from `DATABASE_URL` env var

### Updated `.env.example`

Add database configuration:

```bash
# Database
DATABASE_URL=postgresql://user:password@hostname/database?sslmode=require
```

### Updated `package.json` Scripts

Add database management scripts:

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:studio": "drizzle-kit studio",
    "db:seed": "tsx src/lib/db/seed.ts"
  }
}
```

**Additional dependency for seed script:**
```json
{
  "devDependencies": {
    "tsx": "^4.0.0"
  }
}
```

## Database Schema

### File: `src/lib/db/schema.ts`

Complete schema with all tables, constraints, and type exports.

```typescript
import { pgTable, uuid, text, boolean, integer, timestamp, primaryKey } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Posts table
export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  s3Key: text('s3_key').notNull(),
  published: boolean('published').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

// Post stats table (separate for high-frequency writes)
export const postStats = pgTable('post_stats', {
  postId: uuid('post_id')
    .primaryKey()
    .references(() => posts.id, { onDelete: 'cascade' }),
  views: integer('views').notNull().default(0),
  likes: integer('likes').notNull().default(0)
});

// Tags table
export const tags = pgTable('tags', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique()
});

// Post-tags junction table (many-to-many)
export const postTags = pgTable(
  'post_tags',
  {
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' })
  },
  (table) => ({
    pk: primaryKey({ columns: [table.postId, table.tagId] })
  })
);

// Users table (admin authentication)
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull()
});

// Sessions table (Lucia auth)
export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull()
});

// Relations (for relational queries)
export const postsRelations = relations(posts, ({ one, many }) => ({
  stats: one(postStats, {
    fields: [posts.id],
    references: [postStats.postId]
  }),
  postTags: many(postTags)
}));

export const postStatsRelations = relations(postStats, ({ one }) => ({
  post: one(posts, {
    fields: [postStats.postId],
    references: [posts.id]
  })
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  postTags: many(postTags)
}));

export const postTagsRelations = relations(postTags, ({ one }) => ({
  post: one(posts, {
    fields: [postTags.postId],
    references: [posts.id]
  }),
  tag: one(tags, {
    fields: [postTags.tagId],
    references: [tags.id]
  })
}));

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions)
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id]
  })
}));

// Type exports for use in application code
export type Post = typeof posts.$inferSelect;
export type InsertPost = typeof posts.$inferInsert;

export type PostStats = typeof postStats.$inferSelect;
export type InsertPostStats = typeof postStats.$inferInsert;

export type Tag = typeof tags.$inferSelect;
export type InsertTag = typeof tags.$inferInsert;

export type PostTag = typeof postTags.$inferSelect;
export type InsertPostTag = typeof postTags.$inferInsert;

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export type Session = typeof sessions.$inferSelect;
export type InsertSession = typeof sessions.$inferInsert;
```

**Schema Specifications:**

**posts table:**
- `id`: UUID primary key, auto-generated via `gen_random_uuid()`
- `slug`: Text, not null, unique index
- `title`: Text, not null
- `description`: Text, nullable (for SEO and post previews)
- `s3_key`: Text, not null (S3 object key for Markdown file)
- `published`: Boolean, not null, default false
- `created_at`: Timestamptz, not null, auto-populated with current timestamp
- `updated_at`: Timestamptz, not null, auto-populated with current timestamp

**post_stats table:**
- `post_id`: UUID primary key, foreign key to posts.id with ON DELETE CASCADE
- `views`: Integer, not null, default 0
- `likes`: Integer, not null, default 0

**tags table:**
- `id`: UUID primary key, auto-generated
- `name`: Text, not null, unique index

**post_tags table:**
- `post_id`: UUID, foreign key to posts.id with ON DELETE CASCADE
- `tag_id`: UUID, foreign key to tags.id with ON DELETE CASCADE
- Composite primary key on (post_id, tag_id)

**users table:**
- `id`: UUID primary key, auto-generated
- `username`: Text, not null, unique index
- `password_hash`: Text, not null (bcrypt hash)

**sessions table:**
- `id`: Text primary key (Lucia generates this)
- `user_id`: UUID, foreign key to users.id with ON DELETE CASCADE
- `expires_at`: Timestamptz, not null

## Database Client

### File: `src/lib/db/index.ts`

Exports configured Drizzle client and schema.

```typescript
import { drizzle } from 'drizzle-orm/neon-serverless';
import { Pool } from '@neondatabase/serverless';
import * as schema from './schema';

// Validate DATABASE_URL exists
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is not set');
}

// Create Neon connection pool
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Create Drizzle client with schema
export const db = drizzle(pool, { schema });

// Re-export schema for convenience
export * from './schema';
```

**Client Specifications:**

- Must throw error if `DATABASE_URL` is not set
- Must use Neon serverless Pool for connection
- Must pass schema to drizzle() for relational queries
- Must export `db` as the default client
- Must re-export all schema tables and types

**Usage Example:**

```typescript
import { db, posts, type Post } from '$lib/db';
import { eq } from 'drizzle-orm';

// Type-safe insert
const newPost = await db.insert(posts).values({
  slug: 'hello-world',
  title: 'Hello World',
  s3Key: 'posts/hello-world.md',
  published: true
}).returning();

// Type-safe select
const allPosts: Post[] = await db.select().from(posts);

// Type-safe where clause
const post = await db.select().from(posts).where(eq(posts.slug, 'hello-world'));
```

## Seed Script

### File: `src/lib/db/seed.ts`

Creates initial admin user with bcrypt-hashed password.

```typescript
import { db, users } from './index';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'change-me-in-production';
const SALT_ROUNDS = 10;

async function seed() {
  console.log('Starting database seed...');

  // Check if admin user already exists
  const existingUsers = await db.select().from(users).where(eq(users.username, ADMIN_USERNAME));

  if (existingUsers.length > 0) {
    console.log(`Admin user '${ADMIN_USERNAME}' already exists. Skipping seed.`);
    return;
  }

  // Hash password
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, SALT_ROUNDS);

  // Create admin user
  const [adminUser] = await db
    .insert(users)
    .values({
      username: ADMIN_USERNAME,
      passwordHash
    })
    .returning();

  console.log(`Created admin user: ${adminUser.username} (id: ${adminUser.id})`);
  console.log(`Password: ${ADMIN_PASSWORD}`);
  console.log('Seed complete!');
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });
```

**Seed Specifications:**

- Must be idempotent (safe to run multiple times)
- Must check if admin user exists before creating
- Username defaults to 'admin', configurable via `ADMIN_USERNAME` env var
- Password defaults to 'change-me-in-production', configurable via `ADMIN_PASSWORD` env var
- Must use bcrypt with 10 salt rounds
- Must use `RETURNING` to get created user
- Must log success/failure clearly
- Must exit with code 0 on success, 1 on failure

**Execution:**
```bash
npm run db:seed
```

## Test Specifications

### Schema Validation Tests

**File:** `tests/integration/db/schema.test.ts`

**Test: "posts table has correct schema"**
- Query information_schema to verify posts table exists
- Verify columns: id (uuid), slug (text), title (text), description (text), s3_key (text), published (boolean), created_at (timestamptz), updated_at (timestamptz)
- Verify NOT NULL constraints on id, slug, title, s3_key, published, created_at, updated_at
- Verify unique constraint on slug
- Verify default false on published
- Verify default values on created_at, updated_at

**Test: "post_stats table has correct schema"**
- Verify columns: post_id (uuid, PK), views (integer), likes (integer)
- Verify foreign key to posts.id with ON DELETE CASCADE
- Verify default 0 on views and likes

**Test: "tags table has correct schema"**
- Verify columns: id (uuid), name (text)
- Verify unique constraint on name

**Test: "post_tags table has correct schema"**
- Verify columns: post_id (uuid), tag_id (uuid)
- Verify composite primary key on (post_id, tag_id)
- Verify foreign keys with ON DELETE CASCADE

**Test: "users table has correct schema"**
- Verify columns: id (uuid), username (text), password_hash (text)
- Verify unique constraint on username

**Test: "sessions table has correct schema"**
- Verify columns: id (text), user_id (uuid), expires_at (timestamptz)
- Verify foreign key to users.id with ON DELETE CASCADE

### CRUD Operation Tests

**File:** `tests/integration/db/crud.test.ts`

**Setup:**
- Use test database or transactions that rollback after each test
- Import db client and all table schemas

**Test: "can insert and select post"**
- Input: Insert post with slug, title, s3_key
- Expected: Post returned with id, created_at, updated_at auto-populated
- Expected: published defaults to false
- Verify: Can select by slug and get same data

**Test: "can update post"**
- Input: Insert post, then update title and published
- Expected: Update returns updated row
- Verify: updated_at changes, created_at stays same

**Test: "can delete post"**
- Input: Insert post, then delete by id
- Expected: Delete succeeds
- Verify: Select by id returns empty array

**Test: "can insert post with stats"**
- Input: Insert post, then insert post_stats with matching post_id
- Expected: Both inserts succeed
- Verify: Can select stats by post_id

**Test: "can increment views and likes"**
- Input: Insert post and stats, then update stats
- Expected: Can increment views by 1, likes by 1
- Verify: Select shows updated counts

**Test: "can insert tags and associate with posts"**
- Input: Insert post, insert 2 tags, insert 2 post_tags entries
- Expected: All inserts succeed
- Verify: Can query post_tags and get both tags

**Test: "can insert user with hashed password"**
- Input: Hash password with bcrypt, insert user
- Expected: User returned with id
- Verify: password_hash is stored correctly
- Verify: Can use bcrypt.compare to validate password

**Test: "can insert session for user"**
- Input: Insert user, insert session with user_id and future expires_at
- Expected: Session inserted successfully
- Verify: Can select session by id

### Foreign Key and Constraint Tests

**File:** `tests/integration/db/constraints.test.ts`

**Test: "deleting post cascades to post_stats"**
- Input: Insert post, insert stats, delete post
- Expected: Post deletion succeeds
- Verify: Stats row is automatically deleted (cascade)

**Test: "deleting post cascades to post_tags"**
- Input: Insert post, tag, post_tag, delete post
- Expected: Post deletion succeeds
- Verify: post_tags row is automatically deleted
- Verify: tag still exists (only junction deleted)

**Test: "deleting tag cascades to post_tags"**
- Input: Insert post, tag, post_tag, delete tag
- Expected: Tag deletion succeeds
- Verify: post_tags row is automatically deleted
- Verify: Post still exists

**Test: "deleting user cascades to sessions"**
- Input: Insert user, session, delete user
- Expected: User deletion succeeds
- Verify: Session is automatically deleted

**Test: "cannot insert duplicate slug"**
- Input: Insert post with slug 'test', try to insert another with same slug
- Expected: Second insert throws unique constraint error
- Verify: Error message indicates unique constraint violation

**Test: "cannot insert duplicate username"**
- Input: Insert user with username 'admin', try to insert another with same username
- Expected: Second insert throws unique constraint error

**Test: "cannot insert duplicate tag name"**
- Input: Insert tag with name 'typescript', try to insert another with same name
- Expected: Second insert throws unique constraint error

**Test: "cannot insert duplicate post_tag"**
- Input: Insert post, tag, post_tag, try to insert same post_tag again
- Expected: Second insert throws primary key constraint error

**Test: "cannot insert post_stats for non-existent post"**
- Input: Try to insert post_stats with random UUID not in posts table
- Expected: Insert throws foreign key constraint error

**Test: "cannot insert session for non-existent user"**
- Input: Try to insert session with random user_id not in users table
- Expected: Insert throws foreign key constraint error

### Migration Tests

**File:** `tests/integration/db/migrations.test.ts`

**Test: "can generate migration from schema"**
- Action: Run `drizzle-kit generate`
- Expected: Migration file created in drizzle/migrations/
- Verify: Migration file contains CREATE TABLE statements for all tables

**Test: "can apply migrations"**
- Action: Run `drizzle-kit migrate`
- Expected: Migrations applied successfully to test database
- Verify: All tables exist in database after migration

**Test: "seed script creates admin user"**
- Action: Run seed script
- Expected: Admin user exists in users table
- Verify: Password hash is valid bcrypt hash
- Verify: Can compare password with bcrypt.compare

**Test: "seed script is idempotent"**
- Action: Run seed script twice
- Expected: Second run logs "already exists" message
- Expected: Only one admin user in database

## Validation Criteria

### Functional Requirements

1. Database connection established via DATABASE_URL
2. All six tables created with correct schema
3. All foreign keys enforce referential integrity
4. All cascade deletes work correctly
5. All unique constraints prevent duplicates
6. Type inference works in application code
7. Seed script creates admin user successfully

### Test Coverage

1. All schema validation tests pass
2. All CRUD operation tests pass
3. All constraint tests pass
4. Migration tests pass
5. Test coverage > 90% for db module

### Documentation

1. README includes database setup instructions
2. .env.example documents DATABASE_URL
3. Migration workflow documented
4. Seed script usage documented

### Type Safety

1. All table queries return correctly typed results
2. Insert operations accept correctly typed values
3. TypeScript errors on invalid field access
4. Exported types (Post, User, etc.) match schema

## Notes

- This spec uses Drizzle ORM which provides excellent TypeScript integration while keeping SQL transparent
- Schema follows the design from intent.md exactly
- Foreign key cascades ensure data integrity when deleting posts, tags, or users
- post_stats is a separate table to avoid row locking on high-frequency view/like updates
- Seed script is designed for local development; production would use a different secure setup process
- Migration files should be committed to git for version control
- Neon serverless driver handles connection pooling automatically
