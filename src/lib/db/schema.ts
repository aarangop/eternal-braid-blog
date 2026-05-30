import { pgTable, uuid, text, boolean, integer, timestamp, primaryKey } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Internal Drizzle Symbol used to store column definitions at runtime
const DrizzleColumns = Symbol.for('drizzle:Columns');

// Posts table
export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  s3Key: text('s3_key').notNull(),
  published: boolean('published').notNull().default(false),
  pinned: boolean('pinned').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

// Expose `_` on the posts table for runtime introspection (used by schema tests).
// In drizzle-orm 0.45.x, `_` is a TypeScript-only phantom property; columns are
// stored under Symbol.for('drizzle:Columns') at runtime.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(posts as any)._ = { columns: (posts as any)[DrizzleColumns] };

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
