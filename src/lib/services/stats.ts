import { db, postStats, posts } from '$lib/db';
import { eq, sql } from 'drizzle-orm';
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
      .set({ views: sql`${postStats.views} + 1` })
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
      .set({ likes: sql`${postStats.likes} + 1` })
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
