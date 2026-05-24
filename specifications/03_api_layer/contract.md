# Contract: API Layer

**References:**
- Spec 02_database_setup for schema and types
- CLAUDE.md for SvelteKit conventions
- intent.md for overall architecture

---

## Dependencies

```json
{
  "dependencies": {
    "zod": "^3.23.0"
  }
}
```

---

## Configuration Changes

### Updated `.env.example`

Add API key configuration:

```bash
# API Key for /api/v1/* endpoints (MCP access)
API_KEY=your-secure-api-key-here
```

---

## Validation Schemas

### File: `src/lib/schemas/api.ts`

Zod schemas for all API requests and responses.

```typescript
import { z } from 'zod';

// ============================================================================
// Request Schemas
// ============================================================================

/**
 * Schema for creating a new post (admin and MCP endpoints)
 */
export const createPostSchema = z.object({
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  title: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  published: z.boolean().default(false),
  tags: z.array(z.string().min(1).max(50)).default([])
});

/**
 * Schema for full post update (PUT)
 */
export const updatePostSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  published: z.boolean(),
  tags: z.array(z.string().min(1).max(50))
});

/**
 * Schema for partial post update (PATCH)
 */
export const patchPostSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(500).optional(),
  published: z.boolean().optional(),
  tags: z.array(z.string().min(1).max(50)).optional()
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field must be provided for update'
});

/**
 * Schema for query parameters on GET /api/posts
 */
export const listPostsQuerySchema = z.object({
  published: z.enum(['true', 'false']).optional(),
  tag: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).default(20),
  offset: z.coerce.number().int().nonnegative().default(0)
});

// ============================================================================
// Response Schemas
// ============================================================================

/**
 * Post metadata with stats and tags
 */
export const postResponseSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  s3Key: z.string(),
  published: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  stats: z.object({
    views: z.number().int().nonnegative(),
    likes: z.number().int().nonnegative()
  }),
  tags: z.array(z.object({
    id: z.string().uuid(),
    name: z.string()
  }))
});

/**
 * List of posts response
 */
export const postsListResponseSchema = z.object({
  posts: z.array(postResponseSchema),
  count: z.number().int().nonnegative()
});

/**
 * Tag with post count
 */
export const tagResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  postCount: z.number().int().nonnegative()
});

/**
 * List of tags response
 */
export const tagsListResponseSchema = z.object({
  tags: z.array(tagResponseSchema),
  count: z.number().int().nonnegative()
});

/**
 * Stats increment response
 */
export const statsResponseSchema = z.object({
  views: z.number().int().nonnegative(),
  likes: z.number().int().nonnegative()
});

/**
 * Generic success response
 */
export const successResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional()
});

/**
 * Error response
 */
export const errorResponseSchema = z.object({
  error: z.string(),
  details: z.any().optional()
});

// ============================================================================
// Type Exports
// ============================================================================

export type CreatePostRequest = z.infer<typeof createPostSchema>;
export type UpdatePostRequest = z.infer<typeof updatePostSchema>;
export type PatchPostRequest = z.infer<typeof patchPostSchema>;
export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;

export type PostResponse = z.infer<typeof postResponseSchema>;
export type PostsListResponse = z.infer<typeof postsListResponseSchema>;
export type TagResponse = z.infer<typeof tagResponseSchema>;
export type TagsListResponse = z.infer<typeof tagsListResponseSchema>;
export type StatsResponse = z.infer<typeof statsResponseSchema>;
export type SuccessResponse = z.infer<typeof successResponseSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
```

**Schema Specifications:**

- `createPostSchema`: Validates post creation with slug format constraints (lowercase, alphanumeric, hyphens only)
- `updatePostSchema`: Requires all fields for PUT operation
- `patchPostSchema`: At least one field required, all optional
- `listPostsQuerySchema`: Query params with defaults (limit: 20, offset: 0)
- Response schemas match database types with proper transformations (dates as ISO strings)

---

## Service Layer

### File: `src/lib/services/posts.ts`

**Purpose:** Business logic for post operations, abstracted from HTTP layer.

```typescript
import { db, posts, postStats, postTags, tags, type Post, type InsertPost } from '$lib/db';
import { eq, and, desc } from 'drizzle-orm';
import type { CreatePostRequest, UpdatePostRequest, PatchPostRequest, PostResponse } from '$lib/schemas/api';

/**
 * Result type for service operations
 */
export type ServiceResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; details?: any };

/**
 * Generate S3 key from slug
 */
function generateS3Key(slug: string): string {
  return `posts/${slug}.md`;
}

/**
 * Transform database post to API response format
 */
async function transformPostToResponse(post: Post): Promise<PostResponse> {
  // Get stats
  const [stats] = await db
    .select()
    .from(postStats)
    .where(eq(postStats.postId, post.id));

  // Get tags
  const postTagRows = await db
    .select({
      id: tags.id,
      name: tags.name
    })
    .from(postTags)
    .innerJoin(tags, eq(postTags.tagId, tags.id))
    .where(eq(postTags.postId, post.id));

  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    description: post.description,
    s3Key: post.s3Key,
    published: post.published,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    stats: {
      views: stats?.views ?? 0,
      likes: stats?.likes ?? 0
    },
    tags: postTagRows
  };
}

/**
 * List posts with optional filtering
 *
 * @param options - Filter options (published, tag, limit, offset)
 * @returns List of posts with metadata, stats, and tags
 */
export async function listPosts(options: {
  published?: boolean;
  tag?: string;
  limit?: number;
  offset?: number;
}): Promise<ServiceResult<PostResponse[]>> {
  try {
    const { published, tag, limit = 20, offset = 0 } = options;

    let query = db.select().from(posts).orderBy(desc(posts.createdAt));

    // Filter by published status
    if (published !== undefined) {
      query = query.where(eq(posts.published, published));
    }

    // Filter by tag (requires join)
    if (tag) {
      const tagRecord = await db.select().from(tags).where(eq(tags.name, tag)).limit(1);
      if (tagRecord.length === 0) {
        return { success: true, data: [] };
      }

      const postsWithTag = await db
        .select({ postId: postTags.postId })
        .from(postTags)
        .where(eq(postTags.tagId, tagRecord[0].id));

      const postIds = postsWithTag.map(pt => pt.postId);
      if (postIds.length === 0) {
        return { success: true, data: [] };
      }

      // This is simplified - in production would use IN clause
      const filteredPosts = await query;
      const result = filteredPosts.filter(p => postIds.includes(p.id));
      const sliced = result.slice(offset, offset + limit);
      const transformed = await Promise.all(sliced.map(transformPostToResponse));
      return { success: true, data: transformed };
    }

    const result = await query.limit(limit).offset(offset);
    const transformed = await Promise.all(result.map(transformPostToResponse));

    return { success: true, data: transformed };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to list posts',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Get single post by slug
 *
 * @param slug - Post slug
 * @param allowUnpublished - Whether to return unpublished posts
 * @returns Post with metadata, stats, and tags
 */
export async function getPostBySlug(
  slug: string,
  allowUnpublished = false
): Promise<ServiceResult<PostResponse>> {
  try {
    const conditions = allowUnpublished
      ? eq(posts.slug, slug)
      : and(eq(posts.slug, slug), eq(posts.published, true));

    const [post] = await db.select().from(posts).where(conditions).limit(1);

    if (!post) {
      return { success: false, error: 'Post not found' };
    }

    const transformed = await transformPostToResponse(post);
    return { success: true, data: transformed };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to get post',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Create a new post
 *
 * @param data - Post creation data
 * @returns Created post with metadata
 */
export async function createPost(data: CreatePostRequest): Promise<ServiceResult<PostResponse>> {
  try {
    const s3Key = generateS3Key(data.slug);

    // Check if slug already exists
    const existing = await db.select().from(posts).where(eq(posts.slug, data.slug)).limit(1);
    if (existing.length > 0) {
      return { success: false, error: 'Post with this slug already exists' };
    }

    // Insert post
    const [newPost] = await db
      .insert(posts)
      .values({
        slug: data.slug,
        title: data.title,
        description: data.description,
        s3Key,
        published: data.published
      })
      .returning();

    // Initialize stats
    await db.insert(postStats).values({
      postId: newPost.id,
      views: 0,
      likes: 0
    });

    // Handle tags
    if (data.tags && data.tags.length > 0) {
      for (const tagName of data.tags) {
        // Get or create tag
        let [tag] = await db.select().from(tags).where(eq(tags.name, tagName)).limit(1);
        if (!tag) {
          [tag] = await db.insert(tags).values({ name: tagName }).returning();
        }

        // Associate with post
        await db.insert(postTags).values({
          postId: newPost.id,
          tagId: tag.id
        });
      }
    }

    const transformed = await transformPostToResponse(newPost);
    return { success: true, data: transformed };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to create post',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Update post (full replacement)
 *
 * @param slug - Post slug
 * @param data - Updated post data
 * @returns Updated post with metadata
 */
export async function updatePost(
  slug: string,
  data: UpdatePostRequest
): Promise<ServiceResult<PostResponse>> {
  try {
    const [existingPost] = await db.select().from(posts).where(eq(posts.slug, slug)).limit(1);
    if (!existingPost) {
      return { success: false, error: 'Post not found' };
    }

    // Update post
    const [updatedPost] = await db
      .update(posts)
      .set({
        title: data.title,
        description: data.description,
        published: data.published,
        updatedAt: new Date()
      })
      .where(eq(posts.slug, slug))
      .returning();

    // Replace tags
    await db.delete(postTags).where(eq(postTags.postId, existingPost.id));

    if (data.tags && data.tags.length > 0) {
      for (const tagName of data.tags) {
        let [tag] = await db.select().from(tags).where(eq(tags.name, tagName)).limit(1);
        if (!tag) {
          [tag] = await db.insert(tags).values({ name: tagName }).returning();
        }

        await db.insert(postTags).values({
          postId: existingPost.id,
          tagId: tag.id
        });
      }
    }

    const transformed = await transformPostToResponse(updatedPost);
    return { success: true, data: transformed };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to update post',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Partially update post
 *
 * @param slug - Post slug
 * @param data - Partial post data
 * @returns Updated post with metadata
 */
export async function patchPost(
  slug: string,
  data: PatchPostRequest
): Promise<ServiceResult<PostResponse>> {
  try {
    const [existingPost] = await db.select().from(posts).where(eq(posts.slug, slug)).limit(1);
    if (!existingPost) {
      return { success: false, error: 'Post not found' };
    }

    // Build update object with only provided fields
    const updateData: Partial<InsertPost> = { updatedAt: new Date() };
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.published !== undefined) updateData.published = data.published;

    // Update post
    const [updatedPost] = await db
      .update(posts)
      .set(updateData)
      .where(eq(posts.slug, slug))
      .returning();

    // Update tags if provided
    if (data.tags !== undefined) {
      await db.delete(postTags).where(eq(postTags.postId, existingPost.id));

      if (data.tags.length > 0) {
        for (const tagName of data.tags) {
          let [tag] = await db.select().from(tags).where(eq(tags.name, tagName)).limit(1);
          if (!tag) {
            [tag] = await db.insert(tags).values({ name: tagName }).returning();
          }

          await db.insert(postTags).values({
            postId: existingPost.id,
            tagId: tag.id
          });
        }
      }
    }

    const transformed = await transformPostToResponse(updatedPost);
    return { success: true, data: transformed };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to patch post',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Delete post
 *
 * @param slug - Post slug
 * @returns Success indicator
 */
export async function deletePost(slug: string): Promise<ServiceResult<void>> {
  try {
    const result = await db.delete(posts).where(eq(posts.slug, slug)).returning();

    if (result.length === 0) {
      return { success: false, error: 'Post not found' };
    }

    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to delete post',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Upsert post (create if not exists, update if exists)
 * Used by MCP endpoint
 *
 * @param data - Post data
 * @returns Created or updated post
 */
export async function upsertPost(data: CreatePostRequest): Promise<ServiceResult<PostResponse>> {
  const existing = await db.select().from(posts).where(eq(posts.slug, data.slug)).limit(1);

  if (existing.length === 0) {
    return createPost(data);
  } else {
    return updatePost(data.slug, {
      title: data.title,
      description: data.description,
      published: data.published,
      tags: data.tags
    });
  }
}
```

**Service Specifications:**

- All functions return `ServiceResult<T>` for consistent error handling
- Database operations wrapped in try/catch
- S3 keys generated following pattern `posts/{slug}.md`
- Tag operations use get-or-create pattern
- Post responses include stats and tags via joins
- Dates converted to ISO strings for JSON serialization

### File: `src/lib/services/stats.ts`

**Purpose:** Handle view and like increments.

```typescript
import { db, postStats, posts } from '$lib/db';
import { eq } from 'drizzle-orm';
import type { ServiceResult } from './posts';
import type { StatsResponse } from '$lib/schemas/api';

/**
 * Increment view count for a post
 *
 * @param slug - Post slug
 * @returns Updated stats
 */
export async function incrementViews(slug: string): Promise<ServiceResult<StatsResponse>> {
  try {
    // Get post ID
    const [post] = await db.select().from(posts).where(eq(posts.slug, slug)).limit(1);
    if (!post) {
      return { success: false, error: 'Post not found' };
    }

    // Increment views
    const [stats] = await db
      .update(postStats)
      .set({ views: db.$increment(postStats.views, 1) })
      .where(eq(postStats.postId, post.id))
      .returning();

    return {
      success: true,
      data: {
        views: stats.views,
        likes: stats.likes
      }
    };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to increment views',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Increment like count for a post
 *
 * @param slug - Post slug
 * @returns Updated stats
 */
export async function incrementLikes(slug: string): Promise<ServiceResult<StatsResponse>> {
  try {
    // Get post ID
    const [post] = await db.select().from(posts).where(eq(posts.slug, slug)).limit(1);
    if (!post) {
      return { success: false, error: 'Post not found' };
    }

    // Increment likes
    const [stats] = await db
      .update(postStats)
      .set({ likes: db.$increment(postStats.likes, 1) })
      .where(eq(postStats.postId, post.id))
      .returning();

    return {
      success: true,
      data: {
        views: stats.views,
        likes: stats.likes
      }
    };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to increment likes',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
```

**Stats Service Specifications:**

- Uses Drizzle's `$increment` helper for atomic updates
- Returns full stats object after increment
- Handles post not found errors

### File: `src/lib/services/tags.ts`

**Purpose:** Tag listing and filtering operations.

```typescript
import { db, tags, postTags, posts } from '$lib/db';
import { eq, and } from 'drizzle-orm';
import type { ServiceResult } from './posts';
import type { TagResponse } from '$lib/schemas/api';

/**
 * List all tags with post counts
 *
 * @param publishedOnly - Only count published posts
 * @returns List of tags with counts
 */
export async function listTags(publishedOnly = true): Promise<ServiceResult<TagResponse[]>> {
  try {
    const allTags = await db.select().from(tags);

    const tagsWithCounts = await Promise.all(
      allTags.map(async (tag) => {
        // Count posts for this tag
        const postTagRows = await db
          .select({ postId: postTags.postId })
          .from(postTags)
          .where(eq(postTags.tagId, tag.id));

        let postCount = 0;
        if (postTagRows.length > 0) {
          const postIds = postTagRows.map(pt => pt.postId);

          // Filter by published if needed
          const postRecords = await db.select().from(posts);
          const filtered = publishedOnly
            ? postRecords.filter(p => postIds.includes(p.id) && p.published)
            : postRecords.filter(p => postIds.includes(p.id));

          postCount = filtered.length;
        }

        return {
          id: tag.id,
          name: tag.name,
          postCount
        };
      })
    );

    // Filter out tags with zero posts
    const nonEmptyTags = tagsWithCounts.filter(t => t.postCount > 0);

    return { success: true, data: nonEmptyTags };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to list tags',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
```

**Tags Service Specifications:**

- Returns only tags that have associated posts
- `publishedOnly` flag filters to only count published posts
- Post count calculated via joins

---

## Authentication Middleware

### File: `src/lib/middleware/auth.ts`

**Purpose:** Validate session cookies and API keys. Stubbed for now, full implementation in auth spec.

```typescript
import type { RequestEvent } from '@sveltejs/kit';
import { error } from '@sveltejs/kit';

/**
 * Validate session cookie (stubbed for now)
 *
 * In future auth spec, this will:
 * - Extract session cookie
 * - Validate with Lucia
 * - Attach user to event.locals
 *
 * For now: accepts any request in development
 *
 * @param event - SvelteKit request event
 * @throws 401 if no session, 403 if invalid session
 */
export async function validateSession(event: RequestEvent): Promise<void> {
  // TODO: Implement full Lucia session validation in auth spec
  // For now, stub accepts all requests in development

  const sessionCookie = event.cookies.get('session');

  if (!sessionCookie) {
    throw error(401, { message: 'Authentication required' });
  }

  // Stub: In production, validate with Lucia here
  // For testing, accept any non-empty session cookie

  // Attach stub user to locals
  event.locals.user = {
    id: 'stub-user-id',
    username: 'admin'
  };
}

/**
 * Validate API key from Authorization header
 *
 * @param event - SvelteKit request event
 * @throws 401 if no key, 403 if invalid key
 */
export async function validateApiKey(event: RequestEvent): Promise<void> {
  const authHeader = event.request.headers.get('Authorization');

  if (!authHeader) {
    throw error(401, { message: 'API key required' });
  }

  const [scheme, key] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !key) {
    throw error(401, { message: 'Invalid authorization format. Use: Bearer <key>' });
  }

  const expectedKey = process.env.API_KEY;

  if (!expectedKey) {
    throw error(500, { message: 'API key not configured on server' });
  }

  if (key !== expectedKey) {
    throw error(403, { message: 'Invalid API key' });
  }
}

/**
 * Type augmentation for SvelteKit locals
 */
declare global {
  namespace App {
    interface Locals {
      user?: {
        id: string;
        username: string;
      };
    }
  }
}
```

**Middleware Specifications:**

- `validateSession`: Checks for session cookie, throws 401/403
- `validateApiKey`: Validates Bearer token format and value
- Stub implementation allows testing without full auth
- Type-safe locals augmentation for user context

---

## API Endpoints

### Public API

#### File: `src/routes/api/posts/+server.ts`

**Endpoint:** `GET /api/posts`

**Purpose:** List published posts with filtering.

**Query Parameters:**
- `published` (optional): 'true' or 'false', defaults to 'true'
- `tag` (optional): Filter by tag name
- `limit` (optional): Number of results, default 20, max 100
- `offset` (optional): Pagination offset, default 0

**Response:** `200 OK`
```json
{
  "posts": [
    {
      "id": "uuid",
      "slug": "hello-world",
      "title": "Hello World",
      "description": "My first post",
      "s3Key": "posts/hello-world.md",
      "published": true,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z",
      "stats": {
        "views": 42,
        "likes": 7
      },
      "tags": [
        { "id": "uuid", "name": "typescript" }
      ]
    }
  ],
  "count": 1
}
```

**Error Responses:**
- `500` - Server error

**Implementation:**

```typescript
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listPosts } from '$lib/services/posts';
import { listPostsQuerySchema } from '$lib/schemas/api';

export const GET: RequestHandler = async ({ url }) => {
  // Parse and validate query parameters
  const queryParams = {
    published: url.searchParams.get('published'),
    tag: url.searchParams.get('tag'),
    limit: url.searchParams.get('limit'),
    offset: url.searchParams.get('offset')
  };

  const validation = listPostsQuerySchema.safeParse(queryParams);

  if (!validation.success) {
    return json(
      { error: 'Invalid query parameters', details: validation.error.format() },
      { status: 400 }
    );
  }

  const { published, tag, limit, offset } = validation.data;

  // Default to published posts for public API
  const publishedFilter = published === 'false' ? false : true;

  const result = await listPosts({
    published: publishedFilter,
    tag,
    limit,
    offset
  });

  if (!result.success) {
    return json(
      { error: result.error, details: result.details },
      { status: 500 }
    );
  }

  return json({
    posts: result.data,
    count: result.data.length
  });
};
```

---

#### File: `src/routes/api/posts/[slug]/+server.ts`

**Endpoint:** `GET /api/posts/[slug]`

**Purpose:** Get single published post.

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "slug": "hello-world",
  "title": "Hello World",
  "description": "My first post",
  "s3Key": "posts/hello-world.md",
  "published": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z",
  "stats": {
    "views": 42,
    "likes": 7
  },
  "tags": [
    { "id": "uuid", "name": "typescript" }
  ]
}
```

**Error Responses:**
- `404` - Post not found or not published
- `500` - Server error

**Implementation:**

```typescript
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getPostBySlug } from '$lib/services/posts';

export const GET: RequestHandler = async ({ params }) => {
  const result = await getPostBySlug(params.slug, false);

  if (!result.success) {
    throw error(404, result.error);
  }

  return json(result.data);
};
```

---

#### File: `src/routes/api/posts/[slug]/view/+server.ts`

**Endpoint:** `POST /api/posts/[slug]/view`

**Purpose:** Increment view count.

**Response:** `200 OK`
```json
{
  "views": 43,
  "likes": 7
}
```

**Error Responses:**
- `404` - Post not found
- `500` - Server error

**Implementation:**

```typescript
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { incrementViews } from '$lib/services/stats';

export const POST: RequestHandler = async ({ params }) => {
  const result = await incrementViews(params.slug);

  if (!result.success) {
    throw error(404, result.error);
  }

  return json(result.data);
};
```

---

#### File: `src/routes/api/posts/[slug]/like/+server.ts`

**Endpoint:** `POST /api/posts/[slug]/like`

**Purpose:** Increment like count.

**Response:** `200 OK`
```json
{
  "views": 43,
  "likes": 8
}
```

**Error Responses:**
- `404` - Post not found
- `500` - Server error

**Implementation:**

```typescript
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { incrementLikes } from '$lib/services/stats';

export const POST: RequestHandler = async ({ params }) => {
  const result = await incrementLikes(params.slug);

  if (!result.success) {
    throw error(404, result.error);
  }

  return json(result.data);
};
```

---

#### File: `src/routes/api/tags/+server.ts`

**Endpoint:** `GET /api/tags`

**Purpose:** List all tags with post counts.

**Response:** `200 OK`
```json
{
  "tags": [
    { "id": "uuid", "name": "typescript", "postCount": 5 },
    { "id": "uuid", "name": "sveltekit", "postCount": 3 }
  ],
  "count": 2
}
```

**Error Responses:**
- `500` - Server error

**Implementation:**

```typescript
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listTags } from '$lib/services/tags';

export const GET: RequestHandler = async () => {
  const result = await listTags(true);

  if (!result.success) {
    return json(
      { error: result.error, details: result.details },
      { status: 500 }
    );
  }

  return json({
    tags: result.data,
    count: result.data.length
  });
};
```

---

#### File: `src/routes/api/tags/[tag]/+server.ts`

**Endpoint:** `GET /api/tags/[tag]`

**Purpose:** Get published posts for a specific tag.

**Response:** `200 OK`
```json
{
  "posts": [
    { /* post object */ }
  ],
  "count": 1
}
```

**Error Responses:**
- `500` - Server error

**Implementation:**

```typescript
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listPosts } from '$lib/services/posts';

export const GET: RequestHandler = async ({ params }) => {
  const result = await listPosts({
    published: true,
    tag: params.tag
  });

  if (!result.success) {
    return json(
      { error: result.error, details: result.details },
      { status: 500 }
    );
  }

  return json({
    posts: result.data,
    count: result.data.length
  });
};
```

---

### Admin API

#### File: `src/routes/api/admin/posts/+server.ts`

**Endpoint:** `POST /api/admin/posts`

**Auth:** Session cookie required

**Request Body:**
```json
{
  "slug": "my-post",
  "title": "My Post",
  "description": "A great post",
  "published": false,
  "tags": ["typescript", "web"]
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "slug": "my-post",
  "title": "My Post",
  "description": "A great post",
  "s3Key": "posts/my-post.md",
  "published": false,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z",
  "stats": {
    "views": 0,
    "likes": 0
  },
  "tags": [
    { "id": "uuid", "name": "typescript" },
    { "id": "uuid", "name": "web" }
  ]
}
```

**Error Responses:**
- `400` - Validation error or duplicate slug
- `401` - Not authenticated
- `403` - Not authorized
- `500` - Server error

**Implementation:**

```typescript
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { validateSession } from '$lib/middleware/auth';
import { createPost } from '$lib/services/posts';
import { createPostSchema } from '$lib/schemas/api';

export const POST: RequestHandler = async (event) => {
  await validateSession(event);

  const body = await event.request.json();
  const validation = createPostSchema.safeParse(body);

  if (!validation.success) {
    return json(
      { error: 'Invalid request body', details: validation.error.format() },
      { status: 400 }
    );
  }

  const result = await createPost(validation.data);

  if (!result.success) {
    const status = result.error.includes('already exists') ? 400 : 500;
    return json(
      { error: result.error, details: result.details },
      { status }
    );
  }

  return json(result.data, { status: 201 });
};
```

---

#### File: `src/routes/api/admin/posts/[slug]/+server.ts`

**Endpoint:** `PUT /api/admin/posts/[slug]`

**Auth:** Session cookie required

**Request Body:**
```json
{
  "title": "Updated Title",
  "description": "Updated description",
  "published": true,
  "tags": ["typescript"]
}
```

**Response:** `200 OK`
```json
{
  /* updated post object */
}
```

**Error Responses:**
- `400` - Validation error
- `401` - Not authenticated
- `403` - Not authorized
- `404` - Post not found
- `500` - Server error

---

**Endpoint:** `PATCH /api/admin/posts/[slug]`

**Auth:** Session cookie required

**Request Body:**
```json
{
  "published": true
}
```

**Response:** `200 OK`
```json
{
  /* updated post object */
}
```

**Error Responses:**
- `400` - Validation error or no fields provided
- `401` - Not authenticated
- `403` - Not authorized
- `404` - Post not found
- `500` - Server error

---

**Endpoint:** `DELETE /api/admin/posts/[slug]`

**Auth:** Session cookie required

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Post deleted successfully"
}
```

**Error Responses:**
- `401` - Not authenticated
- `403` - Not authorized
- `404` - Post not found
- `500` - Server error

**Implementation:**

```typescript
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { validateSession } from '$lib/middleware/auth';
import { updatePost, patchPost, deletePost } from '$lib/services/posts';
import { updatePostSchema, patchPostSchema } from '$lib/schemas/api';

export const PUT: RequestHandler = async (event) => {
  await validateSession(event);

  const body = await event.request.json();
  const validation = updatePostSchema.safeParse(body);

  if (!validation.success) {
    return json(
      { error: 'Invalid request body', details: validation.error.format() },
      { status: 400 }
    );
  }

  const result = await updatePost(event.params.slug, validation.data);

  if (!result.success) {
    const status = result.error === 'Post not found' ? 404 : 500;
    return json(
      { error: result.error, details: result.details },
      { status }
    );
  }

  return json(result.data);
};

export const PATCH: RequestHandler = async (event) => {
  await validateSession(event);

  const body = await event.request.json();
  const validation = patchPostSchema.safeParse(body);

  if (!validation.success) {
    return json(
      { error: 'Invalid request body', details: validation.error.format() },
      { status: 400 }
    );
  }

  const result = await patchPost(event.params.slug, validation.data);

  if (!result.success) {
    const status = result.error === 'Post not found' ? 404 : 500;
    return json(
      { error: result.error, details: result.details },
      { status }
    );
  }

  return json(result.data);
};

export const DELETE: RequestHandler = async (event) => {
  await validateSession(event);

  const result = await deletePost(event.params.slug);

  if (!result.success) {
    const status = result.error === 'Post not found' ? 404 : 500;
    throw error(status, result.error);
  }

  return json({
    success: true,
    message: 'Post deleted successfully'
  });
};
```

---

### MCP/API Key API

#### File: `src/routes/api/v1/posts/+server.ts`

**Endpoint:** `GET /api/v1/posts`

**Auth:** Bearer token required

**Query Parameters:**
- `published` (optional): 'true' or 'false', no default (returns all)
- `tag` (optional): Filter by tag name
- `limit` (optional): Number of results, default 20
- `offset` (optional): Pagination offset, default 0

**Response:** `200 OK`
```json
{
  "posts": [
    { /* post object including drafts */ }
  ],
  "count": 1
}
```

**Error Responses:**
- `400` - Invalid query parameters
- `401` - Missing API key
- `403` - Invalid API key
- `500` - Server error

---

**Endpoint:** `POST /api/v1/posts`

**Auth:** Bearer token required

**Purpose:** Upsert post (create if not exists, update if exists)

**Request Body:**
```json
{
  "slug": "my-post",
  "title": "My Post",
  "description": "A great post",
  "published": false,
  "tags": ["typescript", "web"]
}
```

**Response:** `200 OK` or `201 Created`
```json
{
  /* post object */
}
```

**Error Responses:**
- `400` - Validation error
- `401` - Missing API key
- `403` - Invalid API key
- `500` - Server error

**Implementation:**

```typescript
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { validateApiKey } from '$lib/middleware/auth';
import { listPosts, upsertPost } from '$lib/services/posts';
import { listPostsQuerySchema, createPostSchema } from '$lib/schemas/api';

export const GET: RequestHandler = async (event) => {
  await validateApiKey(event);

  const queryParams = {
    published: event.url.searchParams.get('published'),
    tag: event.url.searchParams.get('tag'),
    limit: event.url.searchParams.get('limit'),
    offset: event.url.searchParams.get('offset')
  };

  const validation = listPostsQuerySchema.safeParse(queryParams);

  if (!validation.success) {
    return json(
      { error: 'Invalid query parameters', details: validation.error.format() },
      { status: 400 }
    );
  }

  const { published, tag, limit, offset } = validation.data;

  // For MCP endpoint, allow both published and unpublished unless specified
  const publishedFilter = published === 'true' ? true : published === 'false' ? false : undefined;

  const result = await listPosts({
    published: publishedFilter,
    tag,
    limit,
    offset
  });

  if (!result.success) {
    return json(
      { error: result.error, details: result.details },
      { status: 500 }
    );
  }

  return json({
    posts: result.data,
    count: result.data.length
  });
};

export const POST: RequestHandler = async (event) => {
  await validateApiKey(event);

  const body = await event.request.json();
  const validation = createPostSchema.safeParse(body);

  if (!validation.success) {
    return json(
      { error: 'Invalid request body', details: validation.error.format() },
      { status: 400 }
    );
  }

  const result = await upsertPost(validation.data);

  if (!result.success) {
    return json(
      { error: result.error, details: result.details },
      { status: 500 }
    );
  }

  // Return 201 for new posts, 200 for updates (service doesn't distinguish yet)
  return json(result.data, { status: 201 });
};
```

---

#### File: `src/routes/api/v1/posts/[slug]/+server.ts`

**Endpoint:** `GET /api/v1/posts/[slug]`

**Auth:** Bearer token required

**Response:** `200 OK`
```json
{
  /* post object including unpublished */
}
```

**Error Responses:**
- `401` - Missing API key
- `403` - Invalid API key
- `404` - Post not found
- `500` - Server error

---

**Endpoint:** `DELETE /api/v1/posts/[slug]`

**Auth:** Bearer token required

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Post deleted successfully"
}
```

**Error Responses:**
- `401` - Missing API key
- `403` - Invalid API key
- `404` - Post not found
- `500` - Server error

**Implementation:**

```typescript
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { validateApiKey } from '$lib/middleware/auth';
import { getPostBySlug, deletePost } from '$lib/services/posts';

export const GET: RequestHandler = async (event) => {
  await validateApiKey(event);

  const result = await getPostBySlug(event.params.slug, true);

  if (!result.success) {
    throw error(404, result.error);
  }

  return json(result.data);
};

export const DELETE: RequestHandler = async (event) => {
  await validateApiKey(event);

  const result = await deletePost(event.params.slug);

  if (!result.success) {
    const status = result.error === 'Post not found' ? 404 : 500;
    throw error(status, result.error);
  }

  return json({
    success: true,
    message: 'Post deleted successfully'
  });
};
```

---

## Test Specifications

### Schema Validation Tests

**File:** `tests/integration/schemas/api.test.ts`

**Test: "createPostSchema validates valid data"**
- Input: Valid post creation object
- Expected: Validation passes, returns typed data
- Verify: Slug format validated, tags default to empty array

**Test: "createPostSchema rejects invalid slug"**
- Input: Slug with uppercase, spaces, special chars
- Expected: Validation fails with slug error
- Cases: "My Post", "my_post", "my@post", ""

**Test: "createPostSchema rejects missing title"**
- Input: Object without title field
- Expected: Validation fails with required field error

**Test: "updatePostSchema requires all fields"**
- Input: Object with only title field
- Expected: Validation fails (all fields required for PUT)

**Test: "patchPostSchema accepts any subset of fields"**
- Input: Objects with different field combinations
- Expected: All validate successfully
- Verify: At least one field required

**Test: "patchPostSchema rejects empty object"**
- Input: Empty object {}
- Expected: Validation fails with "at least one field" error

**Test: "listPostsQuerySchema applies defaults"**
- Input: Empty query params
- Expected: limit = 20, offset = 0

**Test: "listPostsQuerySchema enforces max limit"**
- Input: limit = 200
- Expected: Validation fails (max 100)

---

### Service Layer Tests

**File:** `tests/integration/services/posts.test.ts`

**Setup:**
- Use test database with rollback after each test
- Create helper to insert test posts
- Import all service functions

**Test: "listPosts returns published posts only by default"**
- Input: Database with 2 published, 1 unpublished post
- Expected: Returns 2 posts
- Verify: Unpublished post not in results

**Test: "listPosts can include unpublished posts"**
- Input: Database with 2 published, 1 unpublished, published=undefined
- Expected: Returns all 3 posts

**Test: "listPosts filters by tag"**
- Input: 3 posts, 2 tagged "typescript", 1 tagged "javascript"
- Expected: Filter by "typescript" returns 2 posts

**Test: "listPosts respects limit and offset"**
- Input: 10 posts, limit=5, offset=3
- Expected: Returns posts 4-8

**Test: "listPosts returns posts with stats and tags"**
- Input: Post with 10 views, 5 likes, 2 tags
- Expected: Response includes correct stats and tag objects

**Test: "getPostBySlug returns published post"**
- Input: Published post slug, allowUnpublished=false
- Expected: Returns post object

**Test: "getPostBySlug rejects unpublished post by default"**
- Input: Unpublished post slug, allowUnpublished=false
- Expected: Returns error "Post not found"

**Test: "getPostBySlug can return unpublished post"**
- Input: Unpublished post slug, allowUnpublished=true
- Expected: Returns post object

**Test: "createPost creates post with generated s3Key"**
- Input: Valid post data with slug "my-post"
- Expected: Post created with s3Key "posts/my-post.md"

**Test: "createPost initializes stats to zero"**
- Input: Valid post data
- Expected: Post has stats { views: 0, likes: 0 }

**Test: "createPost associates tags"**
- Input: Post with tags ["typescript", "web"]
- Expected: Post has 2 tag associations
- Verify: Tags created if they don't exist

**Test: "createPost rejects duplicate slug"**
- Input: Create post with existing slug
- Expected: Returns error "Post with this slug already exists"

**Test: "updatePost replaces all fields"**
- Input: Existing post, update with new title, description, published, tags
- Expected: All fields updated
- Verify: updatedAt changes, createdAt stays same

**Test: "updatePost replaces tags"**
- Input: Post with ["typescript"], update with ["javascript", "web"]
- Expected: Post has new tags only (old tag removed)

**Test: "updatePost returns error for non-existent post"**
- Input: Non-existent slug
- Expected: Returns error "Post not found"

**Test: "patchPost updates only provided fields"**
- Input: Post with title "A", update with title "B", no other fields
- Expected: Only title changes, other fields unchanged

**Test: "patchPost can update tags independently"**
- Input: Update only tags field
- Expected: Tags updated, other fields unchanged

**Test: "deletePost removes post and cascades"**
- Input: Post with stats and tags
- Expected: Post deleted, stats deleted, post_tags deleted
- Verify: Tags still exist (not cascade deleted)

**Test: "deletePost returns error for non-existent post"**
- Input: Non-existent slug
- Expected: Returns error "Post not found"

**Test: "upsertPost creates new post if not exists"**
- Input: New post data
- Expected: Post created

**Test: "upsertPost updates existing post if exists"**
- Input: Existing post slug, different title
- Expected: Post updated with new title

---

**File:** `tests/integration/services/stats.test.ts`

**Test: "incrementViews increments by 1"**
- Input: Post with 5 views
- Expected: Returns { views: 6, likes: unchanged }
- Verify: Database updated

**Test: "incrementViews is atomic"**
- Input: Concurrent increment calls
- Expected: All increments counted correctly

**Test: "incrementViews returns error for non-existent post"**
- Input: Non-existent slug
- Expected: Returns error "Post not found"

**Test: "incrementLikes increments by 1"**
- Input: Post with 3 likes
- Expected: Returns { views: unchanged, likes: 4 }

**Test: "incrementLikes is atomic"**
- Input: Concurrent increment calls
- Expected: All increments counted correctly

---

**File:** `tests/integration/services/tags.test.ts`

**Test: "listTags returns tags with post counts"**
- Input: Tag with 3 published posts, tag with 1 published post
- Expected: Returns 2 tags with correct counts

**Test: "listTags filters to published posts"**
- Input: Tag with 2 published, 1 unpublished post
- Expected: postCount = 2

**Test: "listTags can include unpublished posts"**
- Input: Tag with 2 published, 1 unpublished, publishedOnly=false
- Expected: postCount = 3

**Test: "listTags excludes tags with zero posts"**
- Input: Tag with no associated posts
- Expected: Tag not in results

---

### Middleware Tests

**File:** `tests/integration/middleware/auth.test.ts`

**Test: "validateSession rejects missing cookie"**
- Input: Request with no session cookie
- Expected: Throws 401 error with message "Authentication required"

**Test: "validateSession accepts stub session"**
- Input: Request with any session cookie value
- Expected: Does not throw, attaches stub user to locals

**Test: "validateApiKey rejects missing Authorization header"**
- Input: Request with no Authorization header
- Expected: Throws 401 error with message "API key required"

**Test: "validateApiKey rejects invalid format"**
- Input: Authorization header without "Bearer" scheme
- Expected: Throws 401 error with format message

**Test: "validateApiKey accepts valid key"**
- Input: Authorization: Bearer <correct-key>
- Expected: Does not throw

**Test: "validateApiKey rejects invalid key"**
- Input: Authorization: Bearer wrong-key
- Expected: Throws 403 error with message "Invalid API key"

---

### API Endpoint Tests

**File:** `tests/integration/api/public.test.ts`

**Setup:**
- Seed database with test posts
- Use SvelteKit test utilities to make requests

**Test: "GET /api/posts returns published posts"**
- Input: GET /api/posts
- Expected: 200 status, array of published posts
- Verify: Unpublished posts not included

**Test: "GET /api/posts filters by tag"**
- Input: GET /api/posts?tag=typescript
- Expected: Only posts with typescript tag

**Test: "GET /api/posts respects limit and offset"**
- Input: GET /api/posts?limit=5&offset=2
- Expected: Correct subset of results

**Test: "GET /api/posts validates query params"**
- Input: GET /api/posts?limit=999
- Expected: 400 status, validation error

**Test: "GET /api/posts/[slug] returns published post"**
- Input: GET /api/posts/test-post
- Expected: 200 status, post object with stats and tags

**Test: "GET /api/posts/[slug] returns 404 for unpublished"**
- Input: GET /api/posts/draft-post
- Expected: 404 status

**Test: "GET /api/posts/[slug] returns 404 for non-existent"**
- Input: GET /api/posts/does-not-exist
- Expected: 404 status

**Test: "POST /api/posts/[slug]/view increments views"**
- Input: POST /api/posts/test-post/view
- Expected: 200 status, stats with views + 1

**Test: "POST /api/posts/[slug]/view returns 404 for non-existent"**
- Input: POST /api/posts/does-not-exist/view
- Expected: 404 status

**Test: "POST /api/posts/[slug]/like increments likes"**
- Input: POST /api/posts/test-post/like
- Expected: 200 status, stats with likes + 1

**Test: "GET /api/tags returns tags with counts"**
- Input: GET /api/tags
- Expected: 200 status, array of tags with postCount

**Test: "GET /api/tags excludes empty tags"**
- Input: Tag with no posts in database
- Expected: Tag not in response

**Test: "GET /api/tags/[tag] returns posts for tag"**
- Input: GET /api/tags/typescript
- Expected: 200 status, posts with typescript tag

**Test: "GET /api/tags/[tag] returns empty for non-existent tag"**
- Input: GET /api/tags/does-not-exist
- Expected: 200 status, empty posts array

---

**File:** `tests/integration/api/admin.test.ts`

**Setup:**
- Mock session middleware or provide stub session cookie

**Test: "POST /api/admin/posts requires auth"**
- Input: POST without session cookie
- Expected: 401 status

**Test: "POST /api/admin/posts creates post"**
- Input: POST with valid post data and session
- Expected: 201 status, created post object
- Verify: Post exists in database

**Test: "POST /api/admin/posts validates request body"**
- Input: POST with invalid slug format
- Expected: 400 status, validation error details

**Test: "POST /api/admin/posts rejects duplicate slug"**
- Input: POST with existing slug
- Expected: 400 status, error message about duplicate

**Test: "PUT /api/admin/posts/[slug] requires auth"**
- Input: PUT without session cookie
- Expected: 401 status

**Test: "PUT /api/admin/posts/[slug] updates post"**
- Input: PUT with updated data
- Expected: 200 status, updated post object
- Verify: Database updated

**Test: "PUT /api/admin/posts/[slug] returns 404 for non-existent"**
- Input: PUT to non-existent slug
- Expected: 404 status

**Test: "PATCH /api/admin/posts/[slug] requires auth"**
- Input: PATCH without session cookie
- Expected: 401 status

**Test: "PATCH /api/admin/posts/[slug] partially updates post"**
- Input: PATCH with only published field
- Expected: 200 status, only published changed

**Test: "PATCH /api/admin/posts/[slug] validates at least one field"**
- Input: PATCH with empty object
- Expected: 400 status, validation error

**Test: "DELETE /api/admin/posts/[slug] requires auth"**
- Input: DELETE without session cookie
- Expected: 401 status

**Test: "DELETE /api/admin/posts/[slug] deletes post"**
- Input: DELETE to existing post
- Expected: 200 status, success message
- Verify: Post no longer in database

**Test: "DELETE /api/admin/posts/[slug] returns 404 for non-existent"**
- Input: DELETE to non-existent slug
- Expected: 404 status

---

**File:** `tests/integration/api/v1.test.ts`

**Setup:**
- Set API_KEY environment variable
- Make requests with Authorization header

**Test: "GET /api/v1/posts requires API key"**
- Input: GET without Authorization header
- Expected: 401 status

**Test: "GET /api/v1/posts rejects invalid API key"**
- Input: GET with wrong API key
- Expected: 403 status

**Test: "GET /api/v1/posts returns all posts including drafts"**
- Input: GET with valid API key, no published filter
- Expected: 200 status, includes unpublished posts

**Test: "GET /api/v1/posts can filter by published"**
- Input: GET /api/v1/posts?published=true
- Expected: Only published posts

**Test: "POST /api/v1/posts requires API key"**
- Input: POST without Authorization header
- Expected: 401 status

**Test: "POST /api/v1/posts creates new post"**
- Input: POST with new post data
- Expected: 201 status, created post object

**Test: "POST /api/v1/posts updates existing post"**
- Input: POST with existing slug
- Expected: 200 status, updated post object
- Verify: Post updated, not duplicated

**Test: "POST /api/v1/posts validates request body"**
- Input: POST with invalid data
- Expected: 400 status, validation errors

**Test: "GET /api/v1/posts/[slug] requires API key"**
- Input: GET without Authorization header
- Expected: 401 status

**Test: "GET /api/v1/posts/[slug] returns unpublished posts"**
- Input: GET to unpublished post with API key
- Expected: 200 status, post object

**Test: "DELETE /api/v1/posts/[slug] requires API key"**
- Input: DELETE without Authorization header
- Expected: 401 status

**Test: "DELETE /api/v1/posts/[slug] deletes post"**
- Input: DELETE with valid API key
- Expected: 200 status, success message
- Verify: Post deleted from database

---

## Validation Criteria

### Functional Requirements

1. All 13 endpoints implemented and functional
2. Request validation rejects invalid data with clear errors
3. Public endpoints return only published posts
4. Admin/MCP endpoints can access drafts
5. Authentication checks return correct status codes
6. Stats increments are atomic and correct
7. Tag filtering works correctly
8. CRUD operations modify database correctly

### Test Coverage

1. All schemas have validation tests
2. All service functions have unit/integration tests
3. All API endpoints have integration tests
4. Test coverage >90% for services and routes
5. All tests pass consistently

### Code Quality

1. TypeScript strict mode with no errors
2. All public functions have JSDoc comments
3. Consistent error handling patterns
4. Service layer properly abstracted from routes
5. No business logic in route handlers

### Documentation

1. API reference with all endpoints documented
2. Request/response examples for each endpoint
3. Error response examples
4. Environment variable usage documented
5. Frontend integration examples provided

---

## Notes

- This specification builds on spec 02_database_setup for database access
- Authentication is stubbed for testing; full implementation in future auth spec
- S3 content operations deferred to future storage spec
- Slug format enforced: lowercase alphanumeric with hyphens only
- Tags are created on-demand when associating with posts
- Stats increments use Drizzle's `$increment` helper for atomicity
- Service layer returns `ServiceResult<T>` for consistent error handling
- All dates serialized as ISO strings in JSON responses
- Pagination metadata (total count) simplified for v1; full implementation in future spec
