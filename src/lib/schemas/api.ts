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
  pinned: z.boolean().default(false),
  tags: z.array(z.string().min(1).max(50)).default([])
});

/**
 * Schema for full post update (PUT)
 */
export const updatePostSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  published: z.boolean(),
  pinned: z.boolean(),
  tags: z.array(z.string().min(1).max(50))
});

/**
 * Schema for partial post update (PATCH)
 */
export const patchPostSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(500).optional(),
  published: z.boolean().optional(),
  pinned: z.boolean().optional(),
  tags: z.array(z.string().min(1).max(50)).optional()
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field must be provided for update'
});

/**
 * Schema for query parameters on GET /api/posts
 */
export const listPostsQuerySchema = z.object({
  published: z.enum(['true', 'false']).optional().nullable(),
  tag: z.string().optional().nullable(),
  limit: z.string().optional().nullable().transform(val => val ? parseInt(val, 10) : 20).pipe(z.number().int().positive().max(100)),
  offset: z.string().optional().nullable().transform(val => val ? parseInt(val, 10) : 0).pipe(z.number().int().nonnegative())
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
  pinned: z.boolean(),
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
