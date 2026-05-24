import { db, tags, postTags, posts } from '$lib/db';
import { eq } from 'drizzle-orm';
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
