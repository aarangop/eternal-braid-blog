# Contract: Frontend-Backend Integration

**References:**
- Spec 03_api_layer for API contracts and response schemas
- `src/lib/data/posts.ts` for existing frontend `Post` interface
- `src/lib/schemas/api.ts` for backend `PostResponse` type
- CLAUDE.md for SvelteKit conventions

---

## Type Definitions

### Frontend Types

**File:** `src/lib/types/frontend.ts`

```typescript
/**
 * Frontend post interface optimized for display
 *
 * Maps from backend PostResponse via adapter
 */
export interface Post {
  id: string;           // UUID from backend
  title: string;        // Direct from backend
  dek: string;          // Backend's 'description' field
  date: string;         // Formatted from backend's 'createdAt' (e.g., "May 18, 2026")
  short: string;        // Short month from date (e.g., "May")
  readTime: number;     // Calculated from markdown length (5 words/sec avg)
  pinned?: boolean;     // Hardcoded initially (future: DB field)
  body?: string[];      // Rendered HTML paragraphs from markdown
  slug: string;         // Direct from backend (for navigation)
  stats?: {             // Optional stats display
    views: number;
    likes: number;
  };
}

/**
 * Page load result with error handling
 */
export interface LoadResult<T> {
  data?: T;
  error?: {
    message: string;
    status: number;
  };
}
```

---

## Adapter Functions

### File: `src/lib/adapters/post.ts`

```typescript
import type { PostResponse } from '$lib/schemas/api';
import type { Post } from '$lib/types/frontend';

/**
 * Calculate read time from markdown content
 * Assumes 250 words/min average reading speed
 *
 * @param markdown - Raw markdown content
 * @returns Read time in minutes (rounded up)
 */
export function calculateReadTime(markdown: string): number {
  const words = markdown.trim().split(/\s+/).length;
  const minutes = words / 250;
  return Math.ceil(Math.max(1, minutes)); // Min 1 minute
}

/**
 * Format ISO date to human-readable format
 *
 * @param isoDate - ISO 8601 date string
 * @returns Formatted date (e.g., "May 18, 2026")
 */
export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  };
  return date.toLocaleDateString('en-US', options);
}

/**
 * Extract short month from ISO date
 *
 * @param isoDate - ISO 8601 date string
 * @returns Short month (e.g., "May")
 */
export function getShortMonth(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('en-US', { month: 'short' });
}

/**
 * Check if post should be pinned
 * Hardcoded initially - replace with DB field in future
 *
 * @param slug - Post slug
 * @returns Whether post is pinned
 */
export function isPinned(slug: string): boolean {
  const pinnedSlugs = ['lump-of-matter', 'hofstadters-mirror', 'fugue-as-mind'];
  return pinnedSlugs.includes(slug);
}

/**
 * Convert backend PostResponse to frontend Post interface
 *
 * @param postResponse - Backend API response
 * @param markdown - Optional markdown content for body and readTime
 * @returns Frontend Post object
 */
export function postResponseToPost(
  postResponse: PostResponse,
  markdown?: string
): Post {
  const date = formatDate(postResponse.createdAt);
  const short = getShortMonth(postResponse.createdAt);
  const readTime = markdown ? calculateReadTime(markdown) : 0;

  return {
    id: postResponse.id,
    slug: postResponse.slug,
    title: postResponse.title,
    dek: postResponse.description || '',
    date,
    short,
    readTime,
    pinned: isPinned(postResponse.slug),
    stats: postResponse.stats,
    body: undefined // Set separately after markdown rendering
  };
}
```

**Adapter Specifications:**

- `calculateReadTime()`: 250 words/min, rounds up, min 1 minute
- `formatDate()`: Locale-aware formatting (en-US)
- `getShortMonth()`: Returns short month name
- `isPinned()`: Hardcoded list of pinned slugs (temporary)
- `postResponseToPost()`: Core adapter, handles optional markdown

---

## Markdown Processing

### File: `src/lib/utils/markdown.ts`

```typescript
import { marked } from 'marked';

/**
 * Render markdown to HTML paragraphs
 * Splits on double newlines and renders each as a paragraph
 *
 * @param markdown - Raw markdown content
 * @returns Array of HTML strings (one per paragraph)
 */
export async function renderMarkdown(markdown: string): Promise<string[]> {
  // Split on double newlines (paragraph breaks)
  const paragraphs = markdown
    .split(/\n\n+/)
    .map(p => p.trim())
    .filter(p => p.length > 0);

  // Render each paragraph through marked
  const rendered = await Promise.all(
    paragraphs.map(async (para) => {
      const html = await marked.parse(para, {
        async: true,
        breaks: false,
        gfm: true
      });
      // Strip wrapping <p> tags that marked adds
      return html.replace(/^<p>|<\/p>\s*$/g, '');
    })
  );

  return rendered;
}
```

**Markdown Specifications:**

- Uses `marked` library (already in dependencies)
- Splits markdown on double newlines for paragraphs
- Returns array of HTML strings matching frontend `body` format
- Strips auto-generated `<p>` tags (frontend adds them)
- Async to support marked's async mode

---

## API Client

### File: `src/lib/api/client.ts`

```typescript
import type { PostResponse, PostsListResponse } from '$lib/schemas/api';

/**
 * Base URL for API requests
 * Uses relative URLs in production (same origin)
 */
const API_BASE = '/api';

/**
 * Fetch wrapper with error handling
 */
async function fetchAPI<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers
    }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      error: response.statusText
    }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * List published posts
 *
 * @param params - Query parameters
 * @returns Posts list response
 */
export async function listPosts(params?: {
  tag?: string;
  limit?: number;
  offset?: number;
}): Promise<PostsListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.tag) searchParams.set('tag', params.tag);
  if (params?.limit) searchParams.set('limit', params.limit.toString());
  if (params?.offset) searchParams.set('offset', params.offset.toString());

  const url = `${API_BASE}/posts?${searchParams.toString()}`;
  return fetchAPI<PostsListResponse>(url);
}

/**
 * Get single post by slug
 *
 * @param slug - Post slug
 * @returns Post response
 */
export async function getPost(slug: string): Promise<PostResponse> {
  return fetchAPI<PostResponse>(`${API_BASE}/posts/${slug}`);
}

/**
 * Fetch markdown content for a post
 *
 * @param slug - Post slug
 * @returns Raw markdown content
 */
export async function getPostContent(slug: string): Promise<string> {
  const response = await fetch(`${API_BASE}/posts/${slug}/content`);

  if (!response.ok) {
    throw new Error(`Failed to fetch content: ${response.statusText}`);
  }

  return response.text();
}

/**
 * Increment view count for a post
 *
 * @param slug - Post slug
 * @returns Updated stats
 */
export async function incrementViews(slug: string): Promise<void> {
  await fetchAPI(`${API_BASE}/posts/${slug}/view`, {
    method: 'POST'
  });
}

/**
 * Increment like count for a post
 *
 * @param slug - Post slug
 * @returns Updated stats
 */
export async function incrementLikes(slug: string): Promise<void> {
  await fetchAPI(`${API_BASE}/posts/${slug}/like`, {
    method: 'POST'
  });
}
```

**API Client Specifications:**

- All functions return typed responses
- Error handling throws with message
- Uses relative URLs (works in SvelteKit SSR and client)
- Separates content fetching from metadata

---

## New API Endpoint: Markdown Content

### File: `src/routes/api/posts/[slug]/content/+server.ts`

**Endpoint:** `GET /api/posts/[slug]/content`

**Purpose:** Fetch raw markdown content from S3 for a published post

**Auth:** Public (no auth required)

**Response:** `200 OK`
```
Content-Type: text/markdown; charset=utf-8

# Post Title

Post content here...
```

**Error Responses:**
- `404` - Post not found or not published
- `404` - Markdown file not found in S3
- `500` - S3 fetch error

**Implementation:**

```typescript
import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getPostBySlug } from '$lib/services/posts';
import { getObject } from '$lib/s3'; // From existing S3 utilities

export const GET: RequestHandler = async ({ params }) => {
  // Get post metadata to verify it's published and get s3Key
  const result = await getPostBySlug(params.slug, false);

  if (!result.success) {
    throw error(404, 'Post not found');
  }

  const post = result.data;

  try {
    // Fetch markdown from S3
    const markdown = await getObject(post.s3Key);

    return new Response(markdown, {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Cache-Control': 'public, max-age=3600' // Cache for 1 hour
      }
    });
  } catch (err) {
    console.error(`Failed to fetch S3 object ${post.s3Key}:`, err);
    throw error(404, 'Post content not found');
  }
};
```

**Endpoint Specifications:**

- Only serves published posts (uses `getPostBySlug` with `allowUnpublished=false`)
- Returns raw markdown (not HTML)
- Sets appropriate Content-Type header
- Caches response for 1 hour
- Requires S3 helper function to exist

---

## S3 Helper Function

### File: `src/lib/s3.ts` (add to existing file)

```typescript
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';

// Existing S3Client initialization...

/**
 * Get object content from S3 as string
 *
 * @param key - S3 object key
 * @returns Object content as UTF-8 string
 * @throws Error if object doesn't exist or fetch fails
 */
export async function getObject(key: string): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: key
  });

  try {
    const response = await s3Client.send(command);

    if (!response.Body) {
      throw new Error('Empty response body');
    }

    // Convert stream to string
    const bodyContents = await response.Body.transformToString('utf-8');
    return bodyContents;
  } catch (err) {
    console.error(`S3 getObject failed for key ${key}:`, err);
    throw err;
  }
}
```

**S3 Helper Specifications:**

- Uses existing S3Client instance
- Converts stream to UTF-8 string
- Throws on errors (caught by endpoint)
- Logs errors for debugging

---

## SvelteKit Load Functions

### File: `src/routes/+page.server.ts`

**Purpose:** Load published posts for homepage

```typescript
import type { PageServerLoad } from './$types';
import { listPosts } from '$lib/api/client';
import { postResponseToPost } from '$lib/adapters/post';
import type { Post } from '$lib/types/frontend';

export const load: PageServerLoad = async () => {
  try {
    const response = await listPosts({ limit: 50 });

    // Transform each PostResponse to Post
    const posts: Post[] = response.posts.map(pr =>
      postResponseToPost(pr)
    );

    // Separate pinned and recent
    const pinned = posts.filter(p => p.pinned);
    const recent = posts.filter(p => !p.pinned);

    return {
      pinned,
      recent
    };
  } catch (err) {
    console.error('Failed to load posts:', err);

    // Return empty arrays on error
    return {
      pinned: [],
      recent: [],
      error: {
        message: 'Failed to load posts',
        status: 500
      }
    };
  }
};
```

**Homepage Load Specifications:**

- Fetches up to 50 posts (more than needed)
- Transforms all posts to frontend format
- Separates pinned vs recent based on `pinned` flag
- Returns empty arrays on error (graceful degradation)
- Error object available for error display

---

### File: `src/routes/blog/[slug]/+page.server.ts`

**Purpose:** Load individual post with markdown content

```typescript
import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getPost, getPostContent } from '$lib/api/client';
import { postResponseToPost } from '$lib/adapters/post';
import { renderMarkdown } from '$lib/utils/markdown';

export const load: PageServerLoad = async ({ params }) => {
  try {
    // Fetch post metadata
    const postResponse = await getPost(params.slug);

    // Fetch markdown content
    const markdown = await getPostContent(params.slug);

    // Transform to frontend format
    const post = postResponseToPost(postResponse, markdown);

    // Render markdown to HTML paragraphs
    const body = await renderMarkdown(markdown);

    return {
      post: {
        ...post,
        body
      }
    };
  } catch (err) {
    console.error(`Failed to load post ${params.slug}:`, err);
    throw error(404, 'Post not found');
  }
};
```

**Post Page Load Specifications:**

- Fetches metadata and content in parallel (can optimize)
- Renders markdown server-side
- Throws 404 on any error (post not found, S3 error, etc.)
- Returns fully hydrated post with body

---

## Component Updates

### File: `src/routes/+page.svelte` (update)

**Changes:**

1. Remove mock data imports
2. Accept data from load function
3. Handle empty state

```typescript
<script lang="ts">
  import { goto } from '$app/navigation';
  import type { PageData } from './$types';
  import Sidebar from '$lib/components/layout/Sidebar.svelte';
  import PostCard from '$lib/components/post/PostCard.svelte';
  import PostListItem from '$lib/components/post/PostListItem.svelte';
  import Eyebrow from '$lib/components/ui/Eyebrow.svelte';
  import BraidMark from '$lib/components/svg/BraidMark.svelte';

  export let data: PageData;

  const INTRO_TEXT =
    "I'm a lump of matter that somehow knows it exists — and I find that deeply weird. I write about that weirdness: consciousness, meaning, AI, philosophy, and the strange loops connecting them all.";

  const pinned = data.pinned || [];
  const recent = data.recent || [];

  function navigateToPost(slug: string): void {
    goto(`/blog/${slug}`);
  }
</script>

<!-- Rest of template unchanged, but use slug instead of id for navigation -->
<PostCard {post} index={i} onclick={() => navigateToPost(post.slug)} />
<PostListItem {post} onclick={() => navigateToPost(post.slug)} />
```

**Homepage Component Specifications:**

- Imports `PageData` type from `./$types`
- Uses `data.pinned` and `data.recent` from load function
- Defaults to empty arrays if undefined
- Changes navigation from `post.id` to `post.slug`
- No other template changes needed

---

### File: `src/routes/blog/[slug]/+page.svelte` (update)

**Changes:**

1. Accept data from load function
2. Add view tracking on mount
3. Like button integration

```typescript
<script lang="ts">
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import type { PageData } from './$types';
  import PostHeader from '$lib/components/layout/PostHeader.svelte';
  import PostFooter from '$lib/components/layout/PostFooter.svelte';
  import PostContent from '$lib/components/post/PostContent.svelte';
  import ThumbButton from '$lib/components/ui/ThumbButton.svelte';
  import BraidMark from '$lib/components/svg/BraidMark.svelte';
  import { incrementViews, incrementLikes } from '$lib/api/client';

  export let data: PageData;

  let liked = false;
  let scrollContainer: HTMLDivElement;

  // Check localStorage for existing like
  onMount(() => {
    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    }

    // Check if user already liked this post
    const likeKey = `liked-${data.post.slug}`;
    liked = localStorage.getItem(likeKey) === 'true';

    // Track view (non-blocking)
    incrementViews(data.post.slug).catch(err => {
      console.error('Failed to track view:', err);
    });
  });

  function handleBack(): void {
    goto('/');
  }

  async function handleLike(): void {
    if (liked) return; // Already liked

    try {
      await incrementLikes(data.post.slug);
      liked = true;
      localStorage.setItem(`liked-${data.post.slug}`, 'true');
    } catch (err) {
      console.error('Failed to record like:', err);
    }
  }
</script>

<!-- Template mostly unchanged, but bind ThumbButton to handleLike -->
<ThumbButton bind:on={liked} onclick={handleLike} />
```

**Post Page Component Specifications:**

- Imports `PageData` type
- Tracks view on mount (fire-and-forget)
- Checks localStorage for existing like
- `handleLike()` calls API and updates localStorage
- Prevents duplicate likes via localStorage flag
- All errors logged but don't block UI

---

### File: `src/lib/components/ui/ThumbButton.svelte` (update)

**Changes:**

Add onclick handler prop:

```typescript
<script lang="ts">
  export let on: boolean = false;
  export let onclick: (() => void) | undefined = undefined;
</script>

<button
  on:click={onclick}
  on:keydown={(e) => {
    if ((e.key === 'Enter' || e.key === ' ') && onclick) {
      e.preventDefault();
      onclick();
    }
  }}
  disabled={on}
  aria-pressed={on}
  aria-label={on ? 'Liked' : 'Like this post'}
  style:/* ... existing styles ... */
>
  <ThumbIcon />
</button>
```

**ThumbButton Specifications:**

- Accepts optional `onclick` handler
- Disabled when `on === true` (already liked)
- Keyboard accessible (Enter/Space)
- ARIA attributes for accessibility

---

## Test Specifications

### Adapter Tests

**File:** `tests/unit/adapters/post.test.ts`

**Test: "calculateReadTime returns correct time"**
- Input: Markdown with 250 words
- Expected: Returns 1 minute
- Cases: 100 words (1 min), 500 words (2 min), 0 words (1 min minimum)

**Test: "formatDate formats ISO dates correctly"**
- Input: "2026-05-18T12:00:00Z"
- Expected: "May 18, 2026"

**Test: "getShortMonth extracts month"**
- Input: "2026-05-18T12:00:00Z"
- Expected: "May"

**Test: "isPinned returns true for pinned slugs"**
- Input: "lump-of-matter"
- Expected: true
- Verify: Returns false for non-pinned slugs

**Test: "postResponseToPost transforms correctly"**
- Input: Valid PostResponse object
- Expected: Post object with all fields mapped
- Verify: `dek` from `description`, `date` formatted, `pinned` set

**Test: "postResponseToPost handles missing description"**
- Input: PostResponse with null description
- Expected: `dek` is empty string

**Test: "postResponseToPost calculates readTime from markdown"**
- Input: PostResponse + 500 word markdown
- Expected: `readTime` is 2

---

### Markdown Tests

**File:** `tests/unit/utils/markdown.test.ts`

**Test: "renderMarkdown splits paragraphs"**
- Input: "Para 1\n\nPara 2\n\nPara 3"
- Expected: Array with 3 elements

**Test: "renderMarkdown renders inline markdown"**
- Input: "This is **bold** text"
- Expected: Array with `["This is <strong>bold</strong> text"]`

**Test: "renderMarkdown strips wrapping p tags"**
- Input: "Simple paragraph"
- Expected: No `<p>` tags in output

**Test: "renderMarkdown handles empty input"**
- Input: ""
- Expected: Empty array

---

### API Client Tests

**File:** `tests/integration/api/client.test.ts`

**Test: "listPosts fetches posts"**
- Input: Call listPosts()
- Expected: Returns PostsListResponse
- Mock: GET /api/posts returns sample data

**Test: "listPosts passes query params"**
- Input: listPosts({ tag: 'typescript', limit: 10 })
- Expected: Requests /api/posts?tag=typescript&limit=10

**Test: "getPost fetches single post"**
- Input: getPost('test-slug')
- Expected: Returns PostResponse
- Mock: GET /api/posts/test-slug returns sample data

**Test: "getPostContent fetches markdown"**
- Input: getPostContent('test-slug')
- Expected: Returns raw markdown string
- Mock: GET /api/posts/test-slug/content returns text

**Test: "incrementViews calls view endpoint"**
- Input: incrementViews('test-slug')
- Expected: POST to /api/posts/test-slug/view
- Verify: Does not throw on success

**Test: "incrementLikes calls like endpoint"**
- Input: incrementLikes('test-slug')
- Expected: POST to /api/posts/test-slug/like

**Test: "API client handles 404 errors"**
- Input: getPost('nonexistent')
- Expected: Throws error with message
- Mock: Returns 404 response

---

### Content Endpoint Tests

**File:** `tests/integration/api/content.test.ts`

**Test: "GET /api/posts/[slug]/content returns markdown"**
- Input: Published post with S3 content
- Expected: 200 status, text/markdown content type
- Verify: Returns actual markdown from S3

**Test: "GET /api/posts/[slug]/content returns 404 for unpublished"**
- Input: Unpublished post slug
- Expected: 404 status

**Test: "GET /api/posts/[slug]/content returns 404 for non-existent"**
- Input: Non-existent slug
- Expected: 404 status

**Test: "GET /api/posts/[slug]/content returns 404 for missing S3 object"**
- Input: Post with invalid s3Key
- Expected: 404 status
- Mock: S3 getObject throws error

**Test: "GET /api/posts/[slug]/content sets cache headers"**
- Input: Valid published post
- Expected: Cache-Control header present

---

### Load Function Tests

**File:** `tests/integration/load/homepage.test.ts`

**Test: "Homepage load function fetches posts"**
- Input: Call load function
- Expected: Returns { pinned, recent }
- Mock: API returns sample posts

**Test: "Homepage load function separates pinned from recent"**
- Input: 3 pinned, 2 recent posts
- Expected: pinned array has 3, recent has 2

**Test: "Homepage load function handles API errors"**
- Input: API throws error
- Expected: Returns empty arrays with error object
- Verify: Does not throw

**Test: "Homepage load function transforms posts"**
- Input: PostResponse objects from API
- Expected: Returns Post objects with all fields

---

**File:** `tests/integration/load/post-page.test.ts`

**Test: "Post page load function fetches post and content"**
- Input: Valid slug
- Expected: Returns post with body array
- Mock: API returns metadata and markdown

**Test: "Post page load function renders markdown"**
- Input: Post with markdown containing paragraphs
- Expected: `body` is array of HTML strings

**Test: "Post page load function throws 404 for non-existent"**
- Input: Non-existent slug
- Expected: Throws SvelteKit error(404)

**Test: "Post page load function calculates readTime"**
- Input: Post with 500 word markdown
- Expected: post.readTime is 2

---

### Component Integration Tests

**File:** `tests/integration/components/homepage.test.ts`

**Test: "Homepage displays posts from load data"**
- Input: Render +page.svelte with mock data
- Expected: PostCard components rendered for pinned
- Expected: PostListItem components rendered for recent
- Use: @testing-library/svelte

**Test: "Homepage navigates to post on click"**
- Input: Click on PostCard
- Expected: goto() called with `/blog/${slug}`

**Test: "Homepage handles empty posts"**
- Input: data = { pinned: [], recent: [] }
- Expected: No errors, empty sections

---

**File:** `tests/integration/components/post-page.test.ts`

**Test: "Post page displays post content"**
- Input: Render with post data including body
- Expected: PostContent rendered with paragraphs
- Use: @testing-library/svelte

**Test: "Post page tracks view on mount"**
- Input: Mount component
- Expected: incrementViews called with slug
- Mock: incrementViews function

**Test: "Post page like button calls API"**
- Input: Click ThumbButton
- Expected: incrementLikes called
- Expected: localStorage set
- Mock: incrementLikes function

**Test: "Post page prevents duplicate likes"**
- Input: localStorage already has like flag
- Expected: ThumbButton disabled, no API call

---

## Validation Criteria

### Functional Requirements

1. Homepage loads and displays posts from database
2. Post pages render markdown content from S3
3. View counts increment on post view
4. Like button increments like count via API
5. Like state persists in localStorage
6. Pinned posts appear in "highlights" section
7. Recent posts appear in "recent" section
8. Post navigation uses slugs correctly
9. 404 pages shown for non-existent posts
10. Loading states handled gracefully

### Type Safety

1. All API responses properly typed
2. Adapter functions type-safe
3. Component props match data shapes
4. No TypeScript errors in any file
5. PageData types generated correctly

### Error Handling

1. API errors logged but don't crash UI
2. Homepage shows empty state on error
3. Post page shows 404 on error
4. View/like tracking failures silent (logged)
5. S3 fetch errors return 404

### Code Quality

1. No mock data in production code paths
2. Mock data preserved for tests
3. Adapter logic isolated and testable
4. API client abstracted from components
5. Components remain display-focused
6. Load functions handle all data fetching

### Testing

1. All adapter functions unit tested
2. Markdown rendering unit tested
3. API client integration tested
4. Load functions integration tested
5. Component rendering tested
6. User interactions tested (clicks, navigation)
7. Test coverage >85% for new code

---

## Notes

- This spec builds on spec 03_api_layer for API endpoints
- Markdown rendering uses `marked` library (already installed)
- S3 content endpoint added to public API
- "Pinned" logic hardcoded initially, will move to DB in future spec
- Read time calculation uses 250 words/min standard
- Like deduplication via localStorage (simple, no backend needed)
- View tracking fire-and-forget (doesn't block page load)
- Cache headers on content endpoint improve performance
- Component templates minimally changed (just data source)
- Type safety maintained across full stack

---

## Dependencies

No new dependencies required:
- `marked` - Already in package.json (for markdown rendering)
- `@aws-sdk/client-s3` - Already in package.json (for S3 access)
- All other utilities use standard library
