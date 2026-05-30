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
    pinned: post.pinned,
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
      const query = published !== undefined
        ? db.select().from(posts).where(eq(posts.published, published)).orderBy(desc(posts.createdAt))
        : db.select().from(posts).orderBy(desc(posts.createdAt));

      const filteredPosts = await query;
      const result = filteredPosts.filter(p => postIds.includes(p.id));
      const sliced = result.slice(offset, offset + limit);
      const transformed = await Promise.all(sliced.map(transformPostToResponse));
      return { success: true, data: transformed };
    }

    // No tag filter
    const query = published !== undefined
      ? db.select().from(posts).where(eq(posts.published, published)).orderBy(desc(posts.createdAt))
      : db.select().from(posts).orderBy(desc(posts.createdAt));

    const result = await query.limit(limit).offset(offset);
    const transformed = await Promise.all(result.map(transformPostToResponse));

    return { success: true, data: transformed };
  } catch (error) {
    console.error('[listPosts] caught error:', error);
    return {
      success: false,
      error: 'Failed to list posts',
      details: error instanceof Error ? error.message : String(error)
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
        published: data.published,
        pinned: data.pinned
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
        pinned: data.pinned,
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
    if (data.pinned !== undefined) updateData.pinned = data.pinned;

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
      pinned: data.pinned,
      tags: data.tags
    });
  }
}
