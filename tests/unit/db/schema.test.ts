/**
 * Database schema tests — posts table pinned column
 * Contract: specifications/08_pinned_posts/contract.md §1
 *
 * Verifies that the posts table schema includes the `pinned` boolean column
 * with NOT NULL and DEFAULT false constraints.
 */

import { describe, it, expect } from 'vitest';
import { posts } from '$lib/db/schema';

describe('posts schema', () => {
  it('should include pinned boolean column', () => {
    // Contract: specifications/08_pinned_posts/contract.md §1
    // The pinned column must exist in the Drizzle schema definition
    // This will FAIL until the schema is updated with:
    //   pinned: boolean('pinned').notNull().default(false)
    const cols = posts._.columns;
    expect(cols).toHaveProperty('pinned');
    expect(cols.pinned.dataType).toBe('boolean');
    expect(cols.pinned.notNull).toBe(true);
    expect(cols.pinned.default).toBe(false);
  });

  it('should infer pinned as boolean in Post type', () => {
    // Contract: specifications/08_pinned_posts/contract.md §1
    // The inferred Post type must carry pinned: boolean
    // TypeScript check: typeof posts.$inferSelect.pinned must be boolean
    // This validates the type-level contract without a DB connection
    type InferredPost = typeof posts.$inferSelect;
    type PinnedFieldType = InferredPost['pinned'];
    // If pinned does not exist on the type, this assertion will fail at compile time
    // At runtime we confirm the column exists in the schema object
    const cols = posts._.columns;
    expect(cols).toHaveProperty('pinned');
    // Confirm the column is boolean datatype (not text, integer, etc.)
    expect((cols as any).pinned.dataType).toBe('boolean');
  });
});
