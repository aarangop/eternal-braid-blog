/**
 * Homepage load function tests for frontend-backend integration
 * Contract: specifications/04_frontend_backend_integration/contract.md
 * Contract: specifications/08_pinned_posts/contract.md §7.5
 *
 * Tests the homepage +page.server.ts load function
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the API client
vi.mock('$lib/api/client', () => ({
  listPosts: vi.fn()
}));

// Contract: specifications/08_pinned_posts/contract.md §7.5
// The postResponseToPost mock now reads pinned from postResponse.pinned directly,
// not from a slug-based lookup list.
vi.mock('$lib/adapters/post', () => ({
  postResponseToPost: vi.fn((postResponse) => ({
    id: postResponse.id,
    slug: postResponse.slug,
    title: postResponse.title,
    dek: postResponse.description || '',
    date: 'May 18, 2026',
    short: 'May',
    readTime: 5,
    pinned: postResponse.pinned, // WAS: slug-based ['lump-of-matter', ...].includes(slug)
    stats: postResponse.stats
  }))
}));

import { load } from '$routes/+page.server';
import { listPosts } from '$lib/api/client';

describe('Homepage Load Function', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch posts from API', async () => {
    // Contract: Homepage load function - fetches posts
    // Contract: Test case - call load function -> returns { pinned, recent }
    // Contract: specifications/08_pinned_posts/contract.md §7.5
    // Mock response includes pinned field on the lump-of-matter post
    const mockResponse = {
      posts: [
        {
          id: '1',
          slug: 'lump-of-matter',
          title: 'Lump of Matter',
          description: 'Test',
          s3Key: 'posts/lump.md',
          published: true,
          pinned: true, // Contract: §7.5 — mock PostResponse must include pinned
          createdAt: '2026-05-18T12:00:00Z',
          updatedAt: '2026-05-18T12:00:00Z',
          stats: { views: 100, likes: 50 },
          tags: []
        }
      ],
      count: 1
    };

    (listPosts as any).mockResolvedValueOnce(mockResponse);

    const result = await load();

    expect(listPosts).toHaveBeenCalledWith({ limit: 50 });
    expect(result).toHaveProperty('pinned');
    expect(result).toHaveProperty('recent');
  });

  it('should separate pinned from recent posts', async () => {
    // Contract: Homepage load function - separates pinned from recent
    // Contract: specifications/08_pinned_posts/contract.md §7.5
    // Uses explicit pinned: true/false on each post object, not slug matching
    //
    // Post 1: { slug: 'lump-of-matter', pinned: true }
    // Post 2: { slug: 'hofstadters-mirror', pinned: true }
    // Post 3: { slug: 'other-post', pinned: false }
    // Post 4: { slug: 'another-post', pinned: false }
    // Assert: result.pinned has length 2, result.recent has length 2
    const mockResponse = {
      posts: [
        {
          id: '1',
          slug: 'lump-of-matter',
          title: 'Lump',
          description: 'Test',
          s3Key: 'posts/lump.md',
          published: true,
          pinned: true, // Contract: §7.5 — explicit pinned field
          createdAt: '2026-05-18T12:00:00Z',
          updatedAt: '2026-05-18T12:00:00Z',
          stats: { views: 100, likes: 50 },
          tags: []
        },
        {
          id: '2',
          slug: 'hofstadters-mirror',
          title: 'Hofstadter',
          description: 'Test',
          s3Key: 'posts/hof.md',
          published: true,
          pinned: true, // Contract: §7.5 — explicit pinned field
          createdAt: '2026-05-17T12:00:00Z',
          updatedAt: '2026-05-17T12:00:00Z',
          stats: { views: 80, likes: 40 },
          tags: []
        },
        {
          id: '3',
          slug: 'other-post',
          title: 'Other',
          description: 'Test',
          s3Key: 'posts/other.md',
          published: true,
          pinned: false, // Contract: §7.5 — explicit pinned field
          createdAt: '2026-05-16T12:00:00Z',
          updatedAt: '2026-05-16T12:00:00Z',
          stats: { views: 60, likes: 30 },
          tags: []
        },
        {
          id: '4',
          slug: 'another-post',
          title: 'Another',
          description: 'Test',
          s3Key: 'posts/another.md',
          published: true,
          pinned: false, // Contract: §7.5 — explicit pinned field
          createdAt: '2026-05-15T12:00:00Z',
          updatedAt: '2026-05-15T12:00:00Z',
          stats: { views: 40, likes: 20 },
          tags: []
        }
      ],
      count: 4
    };

    (listPosts as any).mockResolvedValueOnce(mockResponse);

    const result = await load();

    expect(result.pinned).toHaveLength(2);
    expect(result.recent).toHaveLength(2);
    expect(result.pinned[0].slug).toBe('lump-of-matter');
    expect(result.pinned[1].slug).toBe('hofstadters-mirror');
  });

  it('should handle API errors gracefully', async () => {
    // Contract: Homepage load function - handles API errors
    // Contract: Test case - API throws error -> returns empty arrays with error object
    (listPosts as any).mockRejectedValueOnce(new Error('API Error'));

    const result = await load();

    expect(result.pinned).toEqual([]);
    expect(result.recent).toEqual([]);
    expect(result.error).toBeDefined();
    expect(result.error?.message).toBe('Failed to load posts');
    expect(result.error?.status).toBe(500);
  });

  it('should transform posts to frontend format', async () => {
    // Contract: Homepage load function - transforms posts
    // Contract: specifications/08_pinned_posts/contract.md §7.5
    // mock PostResponse must include pinned: false to satisfy updated PostResponse type
    const mockResponse = {
      posts: [
        {
          id: '1',
          slug: 'test-post',
          title: 'Test Post',
          description: 'Test description',
          s3Key: 'posts/test.md',
          published: true,
          pinned: false, // Contract: §7.5 — must include pinned field
          createdAt: '2026-05-18T12:00:00Z',
          updatedAt: '2026-05-18T12:00:00Z',
          stats: { views: 100, likes: 50 },
          tags: []
        }
      ],
      count: 1
    };

    (listPosts as any).mockResolvedValueOnce(mockResponse);

    const result = await load();

    const allPosts = [...result.pinned, ...result.recent];
    expect(allPosts).toHaveLength(1);
    expect(allPosts[0]).toHaveProperty('id');
    expect(allPosts[0]).toHaveProperty('title');
    expect(allPosts[0]).toHaveProperty('dek');
    expect(allPosts[0]).toHaveProperty('date');
    expect(allPosts[0]).toHaveProperty('short');
    expect(allPosts[0]).toHaveProperty('readTime');
  });

  it('should not throw on error', async () => {
    // Contract: Test case - verify does not throw
    (listPosts as any).mockRejectedValueOnce(new Error('Network error'));

    await expect(load()).resolves.not.toThrow();
  });

  it('should handle empty response', async () => {
    // Contract: Edge case - empty posts list
    // Contract: specifications/08_pinned_posts/contract.md §7.5 — no posts to annotate
    const mockResponse = {
      posts: [],
      count: 0
    };

    (listPosts as any).mockResolvedValueOnce(mockResponse);

    const result = await load();

    expect(result.pinned).toEqual([]);
    expect(result.recent).toEqual([]);
  });
});
