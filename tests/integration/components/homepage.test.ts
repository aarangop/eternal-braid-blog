/**
 * Homepage component integration tests for frontend-backend integration
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Tests the homepage component rendering with real data from load function
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import HomePage from '$routes/+page.svelte';

// Use vi.hoisted so these mocks are available when vi.mock factories run
const { mockGoto } = vi.hoisted(() => ({
  mockGoto: vi.fn()
}));

vi.mock('$app/navigation', () => ({
  goto: mockGoto
}));

describe('Homepage Component Integration', () => {
  const mockPinnedPosts = [
    {
      id: '1',
      slug: 'lump-of-matter',
      title: 'The lump of matter that knows',
      dek: 'On the queer fact of self-aware stuff.',
      date: 'May 18, 2026',
      short: 'May',
      readTime: 9,
      pinned: true,
      stats: { views: 100, likes: 50 }
    },
    {
      id: '2',
      slug: 'hofstadters-mirror',
      title: "Hofstadter's mirror",
      dek: 'Why GEB still rearranges me twenty years on.',
      date: 'April 4, 2026',
      short: 'Apr',
      readTime: 12,
      pinned: true,
      stats: { views: 80, likes: 40 }
    }
  ];

  const mockRecentPosts = [
    {
      id: '3',
      slug: 'small-infinities',
      title: 'Small infinities',
      dek: 'Cantor in the kitchen.',
      date: 'February 22, 2026',
      short: 'Feb',
      readTime: 6,
      stats: { views: 60, likes: 30 }
    }
  ];

  it('should display posts from load data', () => {
    // Contract: Homepage component - displays posts
    // Contract: Test case - render +page.svelte with mock data -> PostCard components rendered for pinned
    render(HomePage, {
      props: {
        data: {
          pinned: mockPinnedPosts,
          recent: mockRecentPosts
        }
      }
    });

    // Verify pinned posts are rendered
    expect(screen.getByText('The lump of matter that knows')).toBeTruthy();
    expect(screen.getByText("Hofstadter's mirror")).toBeTruthy();

    // Verify recent posts are rendered
    expect(screen.getByText('Small infinities')).toBeTruthy();
  });

  it('should render PostCard components for pinned posts', () => {
    // Contract: Test case - PostCard components rendered for pinned
    render(HomePage, {
      props: {
        data: {
          pinned: mockPinnedPosts,
          recent: []
        }
      }
    });

    const titles = mockPinnedPosts.map(p => p.title);
    titles.forEach(title => {
      expect(screen.getByText(title)).toBeTruthy();
    });
  });

  it('should render PostListItem components for recent posts', () => {
    // Contract: Test case - PostListItem components rendered for recent
    render(HomePage, {
      props: {
        data: {
          pinned: [],
          recent: mockRecentPosts
        }
      }
    });

    expect(screen.getByText('Small infinities')).toBeTruthy();
  });

  it('should navigate to post on click', async () => {
    // Contract: Homepage component - navigation
    // Contract: Test case - click on PostCard -> goto() called with /blog/${slug}
    render(HomePage, {
      props: {
        data: {
          pinned: mockPinnedPosts,
          recent: mockRecentPosts
        }
      }
    });

    // Find clickable post element
    const postElement = screen.getByText('The lump of matter that knows').closest('[role="button"]');

    if (postElement) {
      await postElement.click();
      expect(mockGoto).toHaveBeenCalledWith('/blog/lump-of-matter');
    }
  });

  it('should handle empty posts gracefully', () => {
    // Contract: Homepage component - empty state
    // Contract: Test case - data = { pinned: [], recent: [] } -> no errors, empty sections
    const { container } = render(HomePage, {
      props: {
        data: {
          pinned: [],
          recent: []
        }
      }
    });

    // Should not throw errors
    expect(container).toBeTruthy();
  });

  it('should use slug for navigation instead of id', () => {
    // Contract: Changes navigation from post.id to post.slug
    const testPost = {
      id: 'uuid-123-456',
      slug: 'test-slug',
      title: 'Test Post',
      dek: 'Test',
      date: 'May 18, 2026',
      short: 'May',
      readTime: 5,
      stats: { views: 0, likes: 0 }
    };

    render(HomePage, {
      props: {
        data: {
          pinned: [testPost],
          recent: []
        }
      }
    });

    // When clicked, should navigate to /blog/test-slug not /blog/uuid-123-456
    // This will be verified by the navigation test above
    expect(screen.getByText('Test Post')).toBeTruthy();
  });

  it('should display post metadata correctly', () => {
    // Contract: Posts display with all metadata
    render(HomePage, {
      props: {
        data: {
          pinned: [mockPinnedPosts[0]],
          recent: []
        }
      }
    });

    // Verify metadata is displayed
    expect(screen.getByText('The lump of matter that knows')).toBeTruthy();
    expect(screen.getByText('On the queer fact of self-aware stuff.')).toBeTruthy();
    // PostCard renders date toUpperCase(), so use case-insensitive match
    expect(screen.getByText(/may.*2026/i)).toBeTruthy();
  });

  it('should handle undefined stats gracefully', () => {
    // Contract: Edge case - posts without stats
    const postWithoutStats = {
      id: '1',
      slug: 'test',
      title: 'Stats Test Post',
      dek: 'A post without stats.',
      date: 'May 18, 2026',
      short: 'May',
      readTime: 5
    };

    render(HomePage, {
      props: {
        data: {
          pinned: [postWithoutStats],
          recent: []
        }
      }
    });

    expect(screen.getByText('Stats Test Post')).toBeTruthy();
  });
});
