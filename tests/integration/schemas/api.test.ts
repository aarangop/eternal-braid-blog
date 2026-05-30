/**
 * Schema validation tests for API layer
 * Contract: specifications/03_api_layer/contract.md
 * Contract: specifications/08_pinned_posts/contract.md §2
 *
 * These tests validate all Zod schemas used for request/response validation
 * in the API layer, ensuring proper validation rules and defaults.
 */

import { describe, test, expect } from 'vitest';
import {
  createPostSchema,
  updatePostSchema,
  patchPostSchema,
  listPostsQuerySchema,
  postResponseSchema,
  postsListResponseSchema,
  tagResponseSchema,
  tagsListResponseSchema,
  statsResponseSchema,
  successResponseSchema,
  errorResponseSchema
} from '$lib/schemas/api';

describe('Schema Validation Tests', () => {
  describe('createPostSchema', () => {
    test('validates valid data', () => {
      // Contract: Valid post creation object with all required fields
      const validData = {
        slug: 'my-post',
        title: 'My Post',
        description: 'A great post',
        published: false,
        tags: ['typescript', 'web']
      };

      const result = createPostSchema.safeParse(validData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.slug).toBe('my-post');
        expect(result.data.title).toBe('My Post');
        expect(result.data.tags).toEqual(['typescript', 'web']);
      }
    });

    test('applies default values', () => {
      // Contract: Slug format validated, tags default to empty array
      const minimalData = {
        slug: 'minimal-post',
        title: 'Minimal Post'
      };

      const result = createPostSchema.safeParse(minimalData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.published).toBe(false);
        expect(result.data.tags).toEqual([]);
      }
    });

    test('rejects invalid slug with uppercase', () => {
      // Contract: Slug must be lowercase alphanumeric with hyphens
      const invalidData = {
        slug: 'My-Post',
        title: 'My Post'
      };

      const result = createPostSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    test('rejects invalid slug with spaces', () => {
      // Contract: Slug validation case - spaces not allowed
      const invalidData = {
        slug: 'my post',
        title: 'My Post'
      };

      const result = createPostSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    test('rejects invalid slug with underscores', () => {
      // Contract: Slug validation case - only hyphens allowed
      const invalidData = {
        slug: 'my_post',
        title: 'My Post'
      };

      const result = createPostSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    test('rejects invalid slug with special characters', () => {
      // Contract: Slug validation case - no special chars
      const invalidData = {
        slug: 'my@post',
        title: 'My Post'
      };

      const result = createPostSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    test('rejects empty slug', () => {
      // Contract: Slug validation case - must be non-empty
      const invalidData = {
        slug: '',
        title: 'My Post'
      };

      const result = createPostSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    test('rejects missing title', () => {
      // Contract: Object without title field
      const invalidData = {
        slug: 'my-post'
      };

      const result = createPostSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some(i => i.path.includes('title'))).toBe(true);
      }
    });

    test('validates slug max length', () => {
      // Contract: Slug max length is 200 characters
      const longSlug = 'a'.repeat(201);
      const invalidData = {
        slug: longSlug,
        title: 'Test'
      };

      const result = createPostSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    test('validates title max length', () => {
      // Contract: Title max length is 200 characters
      const longTitle = 'A'.repeat(201);
      const invalidData = {
        slug: 'test',
        title: longTitle
      };

      const result = createPostSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    test('validates description max length', () => {
      // Contract: Description max length is 500 characters
      const longDescription = 'A'.repeat(501);
      const invalidData = {
        slug: 'test',
        title: 'Test',
        description: longDescription
      };

      const result = createPostSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    test('accepts pinned: true in createPostSchema', () => {
      // Contract: specifications/08_pinned_posts/contract.md §2
      // createPostSchema gains pinned: z.boolean().default(false)
      // Parsing with pinned: true must succeed and preserve the value
      const data = {
        slug: 'pinned-post',
        title: 'Pinned Post',
        published: false,
        pinned: true,
        tags: []
      };

      const result = createPostSchema.safeParse(data);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.pinned).toBe(true);
      }
    });

    test('defaults pinned to false when omitted in createPostSchema', () => {
      // Contract: specifications/08_pinned_posts/contract.md §2
      // omitting pinned must produce pinned: false via default
      const data = {
        slug: 'default-pinned',
        title: 'Default Pinned'
      };

      const result = createPostSchema.safeParse(data);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.pinned).toBe(false);
      }
    });
  });

  describe('updatePostSchema', () => {
    test('requires all fields', () => {
      // Contract: Object with only title field should fail (all fields required for PUT)
      const partialData = {
        title: 'Updated Title'
      };

      const result = updatePostSchema.safeParse(partialData);
      expect(result.success).toBe(false);
    });

    test('validates when all fields provided', () => {
      // Contract: All fields required for PUT operation
      const validData = {
        title: 'Updated Title',
        description: 'Updated description',
        published: true,
        pinned: false,
        tags: ['typescript']
      };

      const result = updatePostSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    test('validates with nullable description', () => {
      // Contract: Description can be optional/null
      const validData = {
        title: 'Updated Title',
        description: undefined,
        published: true,
        pinned: false,
        tags: []
      };

      const result = updatePostSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    test('accepts pinned: true in updatePostSchema', () => {
      // Contract: specifications/08_pinned_posts/contract.md §2
      // updatePostSchema gains pinned: z.boolean() (required field)
      const validData = {
        title: 'Updated Title',
        published: true,
        pinned: true,
        tags: []
      };

      const result = updatePostSchema.safeParse(validData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.pinned).toBe(true);
      }
    });

    test('rejects updatePostSchema when pinned is omitted', () => {
      // Contract: specifications/08_pinned_posts/contract.md §2
      // updatePostSchema.pinned is required (z.boolean() without .optional())
      // omitting it must fail validation
      const invalidData = {
        title: 'Updated Title',
        published: true,
        tags: []
        // pinned intentionally omitted
      };

      const result = updatePostSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('patchPostSchema', () => {
    test('accepts any subset of fields', () => {
      // Contract: Objects with different field combinations should all validate
      const titleOnly = { title: 'New Title' };
      const publishedOnly = { published: true };
      const tagsOnly = { tags: ['typescript'] };
      const multiple = { title: 'New', published: false };

      expect(patchPostSchema.safeParse(titleOnly).success).toBe(true);
      expect(patchPostSchema.safeParse(publishedOnly).success).toBe(true);
      expect(patchPostSchema.safeParse(tagsOnly).success).toBe(true);
      expect(patchPostSchema.safeParse(multiple).success).toBe(true);
    });

    test('rejects empty object', () => {
      // Contract: Empty object {} should fail - at least one field required
      const emptyData = {};

      const result = patchPostSchema.safeParse(emptyData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some(i =>
          i.message.includes('At least one field')
        )).toBe(true);
      }
    });

    test('validates field constraints when provided', () => {
      // Contract: When fields are provided, they must meet validation rules
      const invalidTitle = { title: '' };
      const invalidTags = { tags: [''] };

      expect(patchPostSchema.safeParse(invalidTitle).success).toBe(false);
      expect(patchPostSchema.safeParse(invalidTags).success).toBe(false);
    });

    test('accepts { pinned: true } as valid patch body', () => {
      // Contract: specifications/08_pinned_posts/contract.md §2
      // patchPostSchema gains pinned: z.boolean().optional()
      // { pinned: true } alone must be a valid patch
      const result = patchPostSchema.safeParse({ pinned: true });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.pinned).toBe(true);
      }
    });

    test('accepts { pinned: false } as valid patch body', () => {
      // Contract: specifications/08_pinned_posts/contract.md §2
      // { pinned: false } must also be a valid single-field patch
      const result = patchPostSchema.safeParse({ pinned: false });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.pinned).toBe(false);
      }
    });
  });

  describe('listPostsQuerySchema', () => {
    test('applies defaults', () => {
      // Contract: Empty query params should get limit = 20, offset = 0
      const emptyQuery = {};

      const result = listPostsQuerySchema.safeParse(emptyQuery);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.limit).toBe(20);
        expect(result.data.offset).toBe(0);
      }
    });

    test('enforces max limit', () => {
      // Contract: limit = 200 should fail (max 100)
      const invalidQuery = { limit: '200' };

      const result = listPostsQuerySchema.safeParse(invalidQuery);
      expect(result.success).toBe(false);
    });

    test('accepts limit of 100', () => {
      // Contract: Max limit is 100
      const validQuery = { limit: '100' };

      const result = listPostsQuerySchema.safeParse(validQuery);
      expect(result.success).toBe(true);
    });

    test('coerces string numbers to integers', () => {
      // Contract: Query params come as strings and should be coerced
      const queryWithStrings = {
        limit: '50',
        offset: '10'
      };

      const result = listPostsQuerySchema.safeParse(queryWithStrings);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.limit).toBe(50);
        expect(result.data.offset).toBe(10);
        expect(typeof result.data.limit).toBe('number');
        expect(typeof result.data.offset).toBe('number');
      }
    });

    test('validates published enum values', () => {
      // Contract: published can be 'true' or 'false'
      const validTrue = { published: 'true' };
      const validFalse = { published: 'false' };
      const invalid = { published: 'maybe' };

      expect(listPostsQuerySchema.safeParse(validTrue).success).toBe(true);
      expect(listPostsQuerySchema.safeParse(validFalse).success).toBe(true);
      expect(listPostsQuerySchema.safeParse(invalid).success).toBe(false);
    });

    test('rejects negative offset', () => {
      // Contract: Offset must be non-negative
      const invalidQuery = { offset: '-5' };

      const result = listPostsQuerySchema.safeParse(invalidQuery);
      expect(result.success).toBe(false);
    });

    test('rejects non-positive limit', () => {
      // Contract: Limit must be positive
      const zeroLimit = { limit: '0' };
      const negativeLimit = { limit: '-10' };

      expect(listPostsQuerySchema.safeParse(zeroLimit).success).toBe(false);
      expect(listPostsQuerySchema.safeParse(negativeLimit).success).toBe(false);
    });
  });

  describe('Response Schemas', () => {
    test('postResponseSchema validates complete post object', () => {
      // Contract: Post response includes all metadata, stats, and tags
      const postData = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        slug: 'test-post',
        title: 'Test Post',
        description: 'A test post',
        s3Key: 'posts/test-post.md',
        published: true,
        pinned: false,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        stats: {
          views: 10,
          likes: 5
        },
        tags: [
          { id: '123e4567-e89b-12d3-a456-426614174001', name: 'typescript' }
        ]
      };

      const result = postResponseSchema.safeParse(postData);
      expect(result.success).toBe(true);
    });

    test('postResponseSchema accepts pinned: true', () => {
      // Contract: specifications/08_pinned_posts/contract.md §2
      // postResponseSchema gains pinned: z.boolean()
      // parsing a response object with pinned: true must succeed
      const postData = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        slug: 'pinned-post',
        title: 'Pinned Post',
        description: 'A pinned post',
        s3Key: 'posts/pinned-post.md',
        published: true,
        pinned: true,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        stats: { views: 0, likes: 0 },
        tags: []
      };

      const result = postResponseSchema.safeParse(postData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.pinned).toBe(true);
      }
    });

    test('postResponseSchema fails when pinned field is absent', () => {
      // Contract: specifications/08_pinned_posts/contract.md §2
      // postResponseSchema.pinned is z.boolean() (required, not optional)
      // parsing without pinned must fail
      const postData = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        slug: 'no-pinned-post',
        title: 'No Pinned Post',
        description: 'Missing pinned field',
        s3Key: 'posts/no-pinned-post.md',
        published: true,
        // pinned intentionally absent
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        stats: { views: 0, likes: 0 },
        tags: []
      };

      const result = postResponseSchema.safeParse(postData);
      expect(result.success).toBe(false);
    });

    test('statsResponseSchema validates stats object', () => {
      // Contract: Stats response with views and likes
      const statsData = {
        views: 42,
        likes: 7
      };

      const result = statsResponseSchema.safeParse(statsData);
      expect(result.success).toBe(true);
    });

    test('tagResponseSchema validates tag with count', () => {
      // Contract: Tag response includes id, name, and postCount
      const tagData = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'typescript',
        postCount: 5
      };

      const result = tagResponseSchema.safeParse(tagData);
      expect(result.success).toBe(true);
    });

    test('postsListResponseSchema validates list response', () => {
      // Contract: List response includes posts array and count
      const listData = {
        posts: [],
        count: 0
      };

      const result = postsListResponseSchema.safeParse(listData);
      expect(result.success).toBe(true);
    });

    test('successResponseSchema validates success response', () => {
      // Contract: Success response with boolean and optional message
      const successData = {
        success: true,
        message: 'Operation completed'
      };

      const result = successResponseSchema.safeParse(successData);
      expect(result.success).toBe(true);
    });

    test('errorResponseSchema validates error response', () => {
      // Contract: Error response with error string and optional details
      const errorData = {
        error: 'Something went wrong',
        details: { field: 'validation error' }
      };

      const result = errorResponseSchema.safeParse(errorData);
      expect(result.success).toBe(true);
    });
  });
});
