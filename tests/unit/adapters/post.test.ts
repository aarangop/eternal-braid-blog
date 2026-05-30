/**
 * Adapter tests for frontend-backend integration
 * Contract: specifications/04_frontend_backend_integration/contract.md
 * Contract: specifications/08_pinned_posts/contract.md §7.1
 *
 * Tests adapter functions that transform backend PostResponse to frontend Post interface
 */

import { describe, it, expect } from 'vitest';
import {
  calculateReadTime,
  formatDate,
  getShortMonth,
  postResponseToPost
} from '$lib/adapters/post';
import type { PostResponse } from '$lib/schemas/api';

describe('calculateReadTime', () => {
  it('should calculate read time at 250 words/min', () => {
    // Contract: calculateReadTime() - 250 words/min, rounds up, min 1 minute
    const markdown250 = Array(250).fill('word').join(' ');
    expect(calculateReadTime(markdown250)).toBe(1);
  });

  it('should round up to next minute', () => {
    // Contract: calculateReadTime() - rounds up
    const markdown260 = Array(260).fill('word').join(' ');
    expect(calculateReadTime(markdown260)).toBe(2);
  });

  it('should return minimum 1 minute for short content', () => {
    // Contract: calculateReadTime() - min 1 minute
    expect(calculateReadTime('just a few words')).toBe(1);
  });

  it('should handle 500 word markdown', () => {
    // Contract: Test case - 500 words should be 2 minutes
    const markdown500 = Array(500).fill('word').join(' ');
    expect(calculateReadTime(markdown500)).toBe(2);
  });

  it('should handle empty markdown', () => {
    // Contract: Edge case - empty input
    expect(calculateReadTime('')).toBe(1);
  });
});

describe('formatDate', () => {
  it('should format ISO date to readable format', () => {
    // Contract: formatDate() - locale-aware formatting (en-US)
    // Contract: Test case - "2026-05-18T12:00:00Z" -> "May 18, 2026"
    const result = formatDate('2026-05-18T12:00:00Z');
    expect(result).toBe('May 18, 2026');
  });

  it('should handle different months', () => {
    // Contract: formatDate() - locale-aware formatting
    expect(formatDate('2026-01-15T00:00:00Z')).toBe('January 15, 2026');
    expect(formatDate('2026-12-25T00:00:00Z')).toBe('December 25, 2026');
  });

  it('should handle dates with different timezones', () => {
    // Contract: Edge case - different timezone formats
    const result = formatDate('2026-05-18T00:00:00+00:00');
    expect(result).toContain('May');
    expect(result).toContain('2026');
  });
});

describe('getShortMonth', () => {
  it('should extract short month from ISO date', () => {
    // Contract: getShortMonth() - returns short month name
    // Contract: Test case - "2026-05-18T12:00:00Z" -> "May"
    expect(getShortMonth('2026-05-18T12:00:00Z')).toBe('May');
  });

  it('should work for different months', () => {
    // Contract: getShortMonth() - returns short month name
    expect(getShortMonth('2026-01-15T00:00:00Z')).toBe('Jan');
    expect(getShortMonth('2026-12-25T00:00:00Z')).toBe('Dec');
    expect(getShortMonth('2026-09-10T00:00:00Z')).toBe('Sep');
  });
});

// NOTE: The isPinned describe block has been intentionally removed.
// Contract: specifications/08_pinned_posts/contract.md §4 — isPinned() is deleted.
// The function no longer exists; the pinned flag is read from the DB.

describe('postResponseToPost', () => {
  // Contract: specifications/08_pinned_posts/contract.md §7.1
  // mockPostResponse now includes pinned: false (previously omitted)
  const mockPostResponse: PostResponse = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    slug: 'test-post',
    title: 'Test Post',
    description: 'This is a test description',
    s3Key: 'posts/test-post.md',
    published: true,
    pinned: false, // ADD — required by contract §7.1 and §2 (postResponseSchema gains pinned)
    createdAt: '2026-05-18T12:00:00Z',
    updatedAt: '2026-05-18T12:00:00Z',
    stats: {
      views: 100,
      likes: 50
    },
    tags: [
      { id: 'tag-1', name: 'philosophy' },
      { id: 'tag-2', name: 'ai' }
    ]
  };

  it('should transform PostResponse to Post interface', () => {
    // Contract: postResponseToPost() - core adapter
    // Contract: Test case - valid PostResponse object -> Post object with all fields mapped
    const result = postResponseToPost(mockPostResponse);

    expect(result.id).toBe(mockPostResponse.id);
    expect(result.slug).toBe(mockPostResponse.slug);
    expect(result.title).toBe(mockPostResponse.title);
    expect(result.stats).toEqual(mockPostResponse.stats);
  });

  it('should map description to dek', () => {
    // Contract: postResponseToPost() - dek from description
    // Contract: Test case - verify dek from description
    const result = postResponseToPost(mockPostResponse);
    expect(result.dek).toBe('This is a test description');
  });

  it('should format date field', () => {
    // Contract: postResponseToPost() - date formatted
    // Contract: Test case - verify date formatted
    const result = postResponseToPost(mockPostResponse);
    expect(result.date).toBe('May 18, 2026');
  });

  it('should set short month field', () => {
    // Contract: postResponseToPost() - short month extracted
    const result = postResponseToPost(mockPostResponse);
    expect(result.short).toBe('May');
  });

  it('should read pinned from PostResponse, not slug', () => {
    // Contract: specifications/08_pinned_posts/contract.md §7.1
    // The pinned flag must come from postResponse.pinned, NOT from a slug lookup.
    //
    // Input A: a slug that was previously in the hardcoded list, but pinned: false
    //   → result.pinned must be false (slug alone does not set pinned)
    const pinnedSlugButFalse = { ...mockPostResponse, slug: 'lump-of-matter', pinned: false };
    expect(postResponseToPost(pinnedSlugButFalse).pinned).toBe(false);

    // Input B: a slug not in any list, but pinned: true
    //   → result.pinned must be true (pinned comes from the field)
    const unknownSlugButTrue = { ...mockPostResponse, slug: 'some-unknown-slug', pinned: true };
    expect(postResponseToPost(unknownSlugButTrue).pinned).toBe(true);
  });

  it('should handle missing description', () => {
    // Contract: postResponseToPost() - handles missing description
    // Contract: Test case - PostResponse with null description -> dek is empty string
    const postWithoutDesc = { ...mockPostResponse, description: null };
    const result = postResponseToPost(postWithoutDesc);
    expect(result.dek).toBe('');
  });

  it('should calculate readTime from markdown when provided', () => {
    // Contract: postResponseToPost() - handles optional markdown
    // Contract: Test case - Post with 500 word markdown -> readTime is 2
    const markdown500 = Array(500).fill('word').join(' ');
    const result = postResponseToPost(mockPostResponse, markdown500);
    expect(result.readTime).toBe(2);
  });

  it('should set readTime to 0 when markdown not provided', () => {
    // Contract: postResponseToPost() - readTime 0 when no markdown
    const result = postResponseToPost(mockPostResponse);
    expect(result.readTime).toBe(0);
  });

  it('should set body to undefined initially', () => {
    // Contract: postResponseToPost() - body undefined (set separately)
    const result = postResponseToPost(mockPostResponse);
    expect(result.body).toBeUndefined();
  });
});
