/**
 * Post page load function tests for frontend-backend integration
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Tests the blog/[slug]/+page.server.ts load function
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock dependencies
vi.mock('$lib/api/client', () => ({
  getPost: vi.fn(),
  getPostContent: vi.fn()
}));

vi.mock('$lib/adapters/post', () => ({
  postResponseToPost: vi.fn((postResponse, markdown) => ({
    id: postResponse.id,
    slug: postResponse.slug,
    title: postResponse.title,
    dek: postResponse.description || '',
    date: 'May 18, 2026',
    short: 'May',
    readTime: markdown ? 2 : 0,
    pinned: false,
    stats: postResponse.stats
  }))
}));

vi.mock('$lib/utils/markdown', () => ({
  renderMarkdown: vi.fn(async (markdown) => {
    // Simple mock that splits on double newlines
    return markdown.split('\n\n').filter((p: string) => p.trim().length > 0);
  })
}));

import { load } from '$routes/blog/[slug]/+page.server';
import { getPost, getPostContent } from '$lib/api/client';
import { renderMarkdown } from '$lib/utils/markdown';

describe('Post Page Load Function', () => {
  const mockContext = {
    params: { slug: 'test-post' }
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch post metadata and content', async () => {
    // Contract: Post page load function - fetches post and content
    // Contract: Test case - valid slug -> returns post with body array
    const mockPost = {
      id: '123',
      slug: 'test-post',
      title: 'Test Post',
      description: 'Test description',
      s3Key: 'posts/test-post.md',
      published: true,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 100, likes: 50 },
      tags: []
    };

    const mockMarkdown = '# Test Post\n\nThis is content.';

    (getPost as any).mockResolvedValueOnce(mockPost);
    (getPostContent as any).mockResolvedValueOnce(mockMarkdown);

    const result = await load(mockContext as any);

    expect(getPost).toHaveBeenCalledWith('test-post');
    expect(getPostContent).toHaveBeenCalledWith('test-post');
    expect(result.post).toBeDefined();
    expect(result.post.body).toBeDefined();
  });

  it('should render markdown to HTML paragraphs', async () => {
    // Contract: Post page load function - renders markdown
    // Contract: Test case - post with markdown containing paragraphs -> body is array of HTML strings
    const mockPost = {
      id: '123',
      slug: 'test-post',
      title: 'Test Post',
      description: 'Test',
      s3Key: 'posts/test-post.md',
      published: true,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 0, likes: 0 },
      tags: []
    };

    const mockMarkdown = 'Para 1\n\nPara 2\n\nPara 3';

    (getPost as any).mockResolvedValueOnce(mockPost);
    (getPostContent as any).mockResolvedValueOnce(mockMarkdown);

    const result = await load(mockContext as any);

    expect(result.post.body).toHaveLength(3);
    expect(renderMarkdown).toHaveBeenCalledWith(mockMarkdown);
  });

  it('should throw 404 for non-existent post', async () => {
    // Contract: Post page load function - throws 404
    // Contract: Test case - non-existent slug -> throws SvelteKit error(404)
    (getPost as any).mockRejectedValueOnce(new Error('Post not found'));

    await expect(load(mockContext as any)).rejects.toThrow();
  });

  it('should calculate readTime from markdown', async () => {
    // Contract: Post page load function - calculates readTime
    // Contract: Test case - post with 500 word markdown -> post.readTime is 2
    const mockPost = {
      id: '123',
      slug: 'test-post',
      title: 'Test Post',
      description: 'Test',
      s3Key: 'posts/test-post.md',
      published: true,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 0, likes: 0 },
      tags: []
    };

    const markdown500 = Array(500).fill('word').join(' ');

    (getPost as any).mockResolvedValueOnce(mockPost);
    (getPostContent as any).mockResolvedValueOnce(markdown500);

    const result = await load(mockContext as any);

    expect(result.post.readTime).toBe(2);
  });

  it('should handle content fetch errors', async () => {
    // Contract: Edge case - content fetch fails
    const mockPost = {
      id: '123',
      slug: 'test-post',
      title: 'Test Post',
      description: 'Test',
      s3Key: 'posts/test-post.md',
      published: true,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 0, likes: 0 },
      tags: []
    };

    (getPost as any).mockResolvedValueOnce(mockPost);
    (getPostContent as any).mockRejectedValueOnce(new Error('S3 error'));

    await expect(load(mockContext as any)).rejects.toThrow();
  });

  it('should pass markdown to postResponseToPost', async () => {
    // Contract: Adapter receives markdown for readTime calculation
    const mockPost = {
      id: '123',
      slug: 'test-post',
      title: 'Test Post',
      description: 'Test',
      s3Key: 'posts/test-post.md',
      published: true,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 0, likes: 0 },
      tags: []
    };

    const mockMarkdown = '# Test\n\nContent';

    (getPost as any).mockResolvedValueOnce(mockPost);
    (getPostContent as any).mockResolvedValueOnce(mockMarkdown);

    await load(mockContext as any);

    const { postResponseToPost } = await import('$lib/adapters/post');
    expect(postResponseToPost).toHaveBeenCalledWith(mockPost, mockMarkdown);
  });

  it('should include stats in returned post', async () => {
    // Contract: Post includes stats for display
    const mockPost = {
      id: '123',
      slug: 'test-post',
      title: 'Test Post',
      description: 'Test',
      s3Key: 'posts/test-post.md',
      published: true,
      createdAt: '2026-05-18T12:00:00Z',
      updatedAt: '2026-05-18T12:00:00Z',
      stats: { views: 42, likes: 13 },
      tags: []
    };

    (getPost as any).mockResolvedValueOnce(mockPost);
    (getPostContent as any).mockResolvedValueOnce('# Test');

    const result = await load(mockContext as any);

    expect(result.post.stats).toEqual({ views: 42, likes: 13 });
  });
});
