/**
 * Content endpoint tests for frontend-backend integration
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Tests the new GET /api/posts/[slug]/content endpoint that serves markdown from S3
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GET } from '$routes/api/posts/[slug]/content/+server';

// Mock dependencies
vi.mock('$lib/services/posts', () => ({
  getPostBySlug: vi.fn()
}));

vi.mock('$lib/s3', () => ({
  getObject: vi.fn()
}));

import { getPostBySlug } from '$lib/services/posts';
import { getObject } from '$lib/s3';

describe('GET /api/posts/[slug]/content', () => {
  const mockContext = {
    params: { slug: 'test-post' }
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return markdown content for published post', async () => {
    // Contract: GET /api/posts/[slug]/content - returns markdown
    // Contract: Test case - published post with S3 content -> 200 status, text/markdown content type
    const mockPost = {
      id: '123',
      slug: 'test-post',
      s3Key: 'posts/test-post.md',
      published: true,
      title: 'Test',
      description: null,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 0, likes: 0 },
      tags: []
    };

    const mockMarkdown = '# Test Post\n\nThis is test content.';

    (getPostBySlug as any).mockResolvedValueOnce({
      success: true,
      data: mockPost
    });

    (getObject as any).mockResolvedValueOnce(mockMarkdown);

    const response = await GET(mockContext as any);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');

    const text = await response.text();
    expect(text).toBe(mockMarkdown);
  });

  it('should return 404 for unpublished post', async () => {
    // Contract: GET /api/posts/[slug]/content - 404 for unpublished
    // Contract: Test case - unpublished post slug -> 404 status
    (getPostBySlug as any).mockResolvedValueOnce({
      success: false,
      error: 'Post not found'
    });

    await expect(GET(mockContext as any)).rejects.toThrow();
  });

  it('should return 404 for non-existent post', async () => {
    // Contract: GET /api/posts/[slug]/content - 404 for non-existent
    // Contract: Test case - non-existent slug -> 404 status
    (getPostBySlug as any).mockResolvedValueOnce({
      success: false,
      error: 'Post not found'
    });

    await expect(GET(mockContext as any)).rejects.toThrow();
  });

  it('should return 404 for missing S3 object', async () => {
    // Contract: GET /api/posts/[slug]/content - 404 for missing S3 object
    // Contract: Test case - post with invalid s3Key -> 404 status
    const mockPost = {
      id: '123',
      slug: 'test-post',
      s3Key: 'posts/missing.md',
      published: true,
      title: 'Test',
      description: null,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 0, likes: 0 },
      tags: []
    };

    (getPostBySlug as any).mockResolvedValueOnce({
      success: true,
      data: mockPost
    });

    (getObject as any).mockRejectedValueOnce(new Error('S3 object not found'));

    await expect(GET(mockContext as any)).rejects.toThrow();
  });

  it('should set cache control headers', async () => {
    // Contract: GET /api/posts/[slug]/content - sets cache headers
    // Contract: Test case - valid published post -> Cache-Control header present
    const mockPost = {
      id: '123',
      slug: 'test-post',
      s3Key: 'posts/test-post.md',
      published: true,
      title: 'Test',
      description: null,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 0, likes: 0 },
      tags: []
    };

    (getPostBySlug as any).mockResolvedValueOnce({
      success: true,
      data: mockPost
    });

    (getObject as any).mockResolvedValueOnce('# Content');

    const response = await GET(mockContext as any);

    expect(response.headers.get('Cache-Control')).toBe('public, max-age=3600');
  });

  it('should call getPostBySlug with allowUnpublished=false', async () => {
    // Contract: Endpoint only serves published posts
    const mockPost = {
      id: '123',
      slug: 'test-post',
      s3Key: 'posts/test-post.md',
      published: true,
      title: 'Test',
      description: null,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 0, likes: 0 },
      tags: []
    };

    (getPostBySlug as any).mockResolvedValueOnce({
      success: true,
      data: mockPost
    });

    (getObject as any).mockResolvedValueOnce('# Content');

    await GET(mockContext as any);

    expect(getPostBySlug).toHaveBeenCalledWith('test-post', false);
  });

  it('should fetch correct S3 key from post metadata', async () => {
    // Contract: Endpoint fetches from S3 using post.s3Key
    const mockPost = {
      id: '123',
      slug: 'test-post',
      s3Key: 'posts/custom-key.md',
      published: true,
      title: 'Test',
      description: null,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 0, likes: 0 },
      tags: []
    };

    (getPostBySlug as any).mockResolvedValueOnce({
      success: true,
      data: mockPost
    });

    (getObject as any).mockResolvedValueOnce('# Content');

    await GET(mockContext as any);

    expect(getObject).toHaveBeenCalledWith('posts/custom-key.md');
  });
});
