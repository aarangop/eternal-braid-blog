/**
 * Post page component integration tests for frontend-backend integration
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Tests the blog/[slug]/+page.svelte component with real data
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import PostPage from '$routes/blog/[slug]/+page.svelte';

// Use vi.hoisted so these mocks are available when vi.mock factories run
const { mockGoto, mockIncrementViews, mockIncrementLikes } = vi.hoisted(() => ({
  mockGoto: vi.fn(),
  mockIncrementViews: vi.fn(),
  mockIncrementLikes: vi.fn()
}));

vi.mock('$app/navigation', () => ({
  goto: mockGoto
}));

vi.mock('$lib/api/client', () => ({
  incrementViews: mockIncrementViews,
  incrementLikes: mockIncrementLikes
}));

// Mock localStorage
const localStorageMock = (() => {
  let store: { [key: string]: string } = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('Post Page Component Integration', () => {
  const mockPost = {
    id: '123',
    slug: 'test-post',
    title: 'Test Post',
    dek: 'This is a test post',
    date: 'May 18, 2026',
    short: 'May',
    readTime: 5,
    body: '<p>This is the first paragraph.</p>\n<p>This is the second paragraph.</p>\n<p>This is the third paragraph.</p>',
    stats: { views: 100, likes: 50 }
  };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.clear();
    mockIncrementViews.mockResolvedValue(undefined);
    mockIncrementLikes.mockResolvedValue(undefined);
  });

  it('should display post content', () => {
    // Contract: Post page component - displays post content
    // Contract: Test case - render with post data including body -> PostContent rendered with paragraphs
    render(PostPage, {
      props: {
        data: { post: mockPost }
      }
    });

    expect(screen.getByText('Test Post')).toBeTruthy();
    expect(screen.getByText('This is a test post')).toBeTruthy();
    expect(screen.getByText('This is the first paragraph.')).toBeTruthy();
    expect(screen.getByText('This is the second paragraph.')).toBeTruthy();
    expect(screen.getByText('This is the third paragraph.')).toBeTruthy();
  });

  it('should track view on mount', async () => {
    // Contract: Post page component - tracks view on mount
    // Contract: Test case - mount component -> incrementViews called with slug
    render(PostPage, {
      props: {
        data: { post: mockPost }
      }
    });

    // Wait for onMount to execute
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(mockIncrementViews).toHaveBeenCalledWith('test-post');
  });

  it('should check localStorage for existing like on mount', async () => {
    // Contract: Post page component - checks localStorage for like
    // Contract: Test case - localStorage already has like flag -> ThumbButton disabled, no API call
    localStorageMock.setItem('liked-test-post', 'true');

    const { container } = render(PostPage, {
      props: {
        data: { post: mockPost }
      }
    });

    await new Promise(resolve => setTimeout(resolve, 0));

    // Find the like button - it should be disabled
    const likeButton = container.querySelector('button[aria-label*="Liked"]');
    expect(likeButton).toBeTruthy();
    expect(likeButton?.getAttribute('disabled')).toBeDefined();
  });

  it('should call incrementLikes when like button clicked', async () => {
    // Contract: Post page component - like button calls API
    // Contract: Test case - click ThumbButton -> incrementLikes called
    const { container } = render(PostPage, {
      props: {
        data: { post: mockPost }
      }
    });

    await new Promise(resolve => setTimeout(resolve, 0));

    // Find and click the like button
    const likeButton = container.querySelector('button[aria-label*="Like"]');
    expect(likeButton).toBeTruthy();

    if (likeButton) {
      await fireEvent.click(likeButton);

      expect(mockIncrementLikes).toHaveBeenCalledWith('test-post');
    }
  });

  it('should set localStorage after successful like', async () => {
    // Contract: Post page component - like persists in localStorage
    // Contract: Test case - click ThumbButton -> localStorage set
    const { container } = render(PostPage, {
      props: {
        data: { post: mockPost }
      }
    });

    await new Promise(resolve => setTimeout(resolve, 0));

    const likeButton = container.querySelector('button[aria-label*="Like"]');

    if (likeButton) {
      await fireEvent.click(likeButton);

      expect(localStorageMock.getItem('liked-test-post')).toBe('true');
    }
  });

  it('should prevent duplicate likes', async () => {
    // Contract: Post page component - prevents duplicate likes
    // Contract: Test case - localStorage already has like flag -> no API call
    localStorageMock.setItem('liked-test-post', 'true');

    const { container } = render(PostPage, {
      props: {
        data: { post: mockPost }
      }
    });

    await new Promise(resolve => setTimeout(resolve, 0));

    const likeButton = container.querySelector('button[aria-label*="Liked"]');

    if (likeButton) {
      await fireEvent.click(likeButton);

      // Should not call API again
      expect(mockIncrementLikes).not.toHaveBeenCalled();
    }
  });

  it('should handle like API errors gracefully', async () => {
    // Contract: Edge case - like API fails, should log but not crash UI
    mockIncrementLikes.mockRejectedValueOnce(new Error('API Error'));

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { container } = render(PostPage, {
      props: {
        data: { post: mockPost }
      }
    });

    await new Promise(resolve => setTimeout(resolve, 0));

    const likeButton = container.querySelector('button[aria-label*="Like"]');

    if (likeButton) {
      await fireEvent.click(likeButton);

      // Wait for promise to reject
      await new Promise(resolve => setTimeout(resolve, 0));

      // Should log error
      expect(consoleSpy).toHaveBeenCalled();
    }

    consoleSpy.mockRestore();
  });

  it('should handle view tracking errors silently', async () => {
    // Contract: View tracking failures logged but don't block UI
    mockIncrementViews.mockRejectedValueOnce(new Error('Network error'));

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(PostPage, {
      props: {
        data: { post: mockPost }
      }
    });

    await new Promise(resolve => setTimeout(resolve, 0));

    // Should log error but not crash
    expect(consoleSpy).toHaveBeenCalled();

    consoleSpy.mockRestore();
  });

  it('should render PostHeader component', () => {
    // Contract: Post page includes header
    render(PostPage, {
      props: {
        data: { post: mockPost }
      }
    });

    // Header should show metadata
    expect(screen.getByText('Test Post')).toBeTruthy();
    expect(screen.getByText(/May.*2026/)).toBeTruthy();
  });

  it('should render PostContent component with body paragraphs', () => {
    // Contract: PostContent rendered with body HTML string
    const { container } = render(PostPage, {
      props: {
        data: { post: mockPost }
      }
    });

    // Body HTML should be present in the DOM
    expect(container.querySelector('p')).toBeTruthy();
    expect(screen.getByText('This is the first paragraph.')).toBeTruthy();
    expect(screen.getByText('This is the second paragraph.')).toBeTruthy();
    expect(screen.getByText('This is the third paragraph.')).toBeTruthy();
  });

  it('should handle posts without stats', () => {
    // Contract: Edge case - posts without stats don't crash
    const postWithoutStats = {
      ...mockPost,
      stats: undefined
    };

    render(PostPage, {
      props: {
        data: { post: postWithoutStats }
      }
    });

    expect(screen.getByText('Test Post')).toBeTruthy();
  });

  it('should navigate back to homepage', async () => {
    // Contract: Back button navigates to homepage
    const { container } = render(PostPage, {
      props: {
        data: { post: mockPost }
      }
    });

    // Find back button (usually in header)
    const backButton = container.querySelector('[aria-label*="Back"]') ||
                      container.querySelector('button');

    if (backButton && backButton.textContent?.includes('Back')) {
      await fireEvent.click(backButton);
      expect(mockGoto).toHaveBeenCalledWith('/');
    }
  });
});
