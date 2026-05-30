/**
 * API client tests for frontend-backend integration
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Tests API client functions that communicate with backend REST endpoints
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  listPosts,
  getPost,
  getPostContent,
  incrementViews,
  incrementLikes
} from '$lib/api/client';
import type { PostsListResponse, PostResponse } from '$lib/schemas/api';

describe('API Client', () => {
  // Mock fetch globally
  const originalFetch = global.fetch;

  beforeEach(() => {
    // Reset fetch mock before each test
    global.fetch = vi.fn();
  });

  afterEach(() => {
    // Restore original fetch
    global.fetch = originalFetch;
  });

  describe('listPosts', () => {
    const mockResponse: PostsListResponse = {
      posts: [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          slug: 'test-post',
          title: 'Test Post',
          description: 'Test description',
          s3Key: 'posts/test-post.md',
          published: true,
          pinned: false,
          createdAt: '2026-05-18T12:00:00Z',
          updatedAt: '2026-05-18T12:00:00Z',
          stats: { views: 100, likes: 50 },
          tags: []
        }
      ],
      count: 1
    };

    it('should fetch posts list', async () => {
      // Contract: listPosts() - returns PostsListResponse
      // Contract: Test case - call listPosts() -> returns PostsListResponse
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const result = await listPosts();

      expect(result).toEqual(mockResponse);
      expect(result.posts).toHaveLength(1);
      expect(result.count).toBe(1);
    });

    it('should pass query parameters correctly', async () => {
      // Contract: listPosts() - accepts params (tag, limit, offset)
      // Contract: Test case - listPosts({ tag: 'typescript', limit: 10 }) -> requests /api/posts?tag=typescript&limit=10
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      await listPosts({ tag: 'typescript', limit: 10, offset: 5 });

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/posts?tag=typescript&limit=10&offset=5',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json'
          })
        })
      );
    });

    it('should handle optional parameters', async () => {
      // Contract: Edge case - optional parameters should be omitted from query string
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      await listPosts({});

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/posts?',
        expect.any(Object)
      );
    });
  });

  describe('getPost', () => {
    const mockPost: PostResponse = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      slug: 'test-post',
      title: 'Test Post',
      description: 'Test description',
      s3Key: 'posts/test-post.md',
      published: true,
      pinned: false,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 100, likes: 50 },
      tags: []
    };

    it('should fetch single post by slug', async () => {
      // Contract: getPost() - returns PostResponse
      // Contract: Test case - getPost('test-slug') -> returns PostResponse
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockPost
      });

      const result = await getPost('test-slug');

      expect(result).toEqual(mockPost);
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/posts/test-slug',
        expect.any(Object)
      );
    });
  });

  describe('getPostContent', () => {
    it('should fetch markdown content', async () => {
      // Contract: getPostContent() - returns raw markdown string
      // Contract: Test case - getPostContent('test-slug') -> returns raw markdown
      const mockMarkdown = '# Test Post\n\nThis is test content.';

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockMarkdown
      });

      const result = await getPostContent('test-slug');

      expect(result).toBe(mockMarkdown);
      expect(global.fetch).toHaveBeenCalledWith('/api/posts/test-slug/content');
    });

    it('should throw error on failed fetch', async () => {
      // Contract: Edge case - handle fetch errors
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        statusText: 'Not Found'
      });

      await expect(getPostContent('nonexistent')).rejects.toThrow(
        'Failed to fetch content: Not Found'
      );
    });
  });

  describe('incrementViews', () => {
    it('should call view endpoint with POST', async () => {
      // Contract: incrementViews() - POST to /api/posts/[slug]/view
      // Contract: Test case - incrementViews('test-slug') -> POST to /api/posts/test-slug/view
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({})
      });

      await incrementViews('test-slug');

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/posts/test-slug/view',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json'
          })
        })
      );
    });

    it('should not throw on success', async () => {
      // Contract: Test case - does not throw on success
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({})
      });

      await expect(incrementViews('test-slug')).resolves.not.toThrow();
    });
  });

  describe('incrementLikes', () => {
    it('should call like endpoint with POST', async () => {
      // Contract: incrementLikes() - POST to /api/posts/[slug]/like
      // Contract: Test case - incrementLikes('test-slug') -> POST to /api/posts/test-slug/like
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({})
      });

      await incrementLikes('test-slug');

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/posts/test-slug/like',
        expect.objectContaining({
          method: 'POST'
        })
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle 404 errors', async () => {
      // Contract: API client handles errors
      // Contract: Test case - getPost('nonexistent') -> throws error with message
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json: async () => ({ error: 'Post not found' })
      });

      await expect(getPost('nonexistent')).rejects.toThrow('Post not found');
    });

    it('should handle network errors', async () => {
      // Contract: Edge case - network failures
      (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

      await expect(getPost('test')).rejects.toThrow('Network error');
    });

    it('should handle malformed JSON error responses', async () => {
      // Contract: Edge case - malformed error responses
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: async () => {
          throw new Error('Invalid JSON');
        }
      });

      await expect(getPost('test')).rejects.toThrow();
    });

    it('should use status text when error message unavailable', async () => {
      // Contract: Error handling - fallback to statusText
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: async () => ({})
      });

      await expect(getPost('test')).rejects.toThrow('HTTP 500');
    });
  });
});
