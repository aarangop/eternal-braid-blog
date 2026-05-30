# Tasks: Frontend-Backend Integration

**Order:** Strict TDD - tests first (red), implementation second (green), verify third.

---

## Phase 1: Type Definitions and Adapters

### Frontend Types
- [ ] Write tests for `Post` interface mapping (unit test)
- [ ] Create `src/lib/types/frontend.ts` with `Post` and `LoadResult` types
- [ ] Verify TypeScript compiles with no errors

### Adapter Functions
- [ ] Write tests for `calculateReadTime()` (red phase)
- [ ] Implement `calculateReadTime()` in `src/lib/adapters/post.ts` (green phase)
- [ ] Verify tests pass

- [ ] Write tests for `formatDate()` (red phase)
- [ ] Implement `formatDate()` (green phase)
- [ ] Verify tests pass

- [ ] Write tests for `getShortMonth()` (red phase)
- [ ] Implement `getShortMonth()` (green phase)
- [ ] Verify tests pass

- [ ] Write tests for `isPinned()` (red phase)
- [ ] Implement `isPinned()` with hardcoded slugs (green phase)
- [ ] Verify tests pass

- [ ] Write tests for `postResponseToPost()` (red phase)
- [ ] Implement `postResponseToPost()` (green phase)
- [ ] Verify tests pass

---

## Phase 2: Markdown Processing

- [ ] Write tests for `renderMarkdown()` (red phase)
- [ ] Create `src/lib/utils/markdown.ts` with `renderMarkdown()` (green phase)
- [ ] Verify tests pass
- [ ] Test paragraph splitting edge cases
- [ ] Test inline markdown rendering
- [ ] Test empty input handling

---

## Phase 3: API Client

- [ ] Write tests for `fetchAPI()` wrapper (red phase)
- [ ] Create `src/lib/api/client.ts` with base fetch wrapper (green phase)
- [ ] Verify tests pass

- [ ] Write tests for `listPosts()` (red phase)
- [ ] Implement `listPosts()` (green phase)
- [ ] Verify tests pass

- [ ] Write tests for `getPost()` (red phase)
- [ ] Implement `getPost()` (green phase)
- [ ] Verify tests pass

- [ ] Write tests for `getPostContent()` (red phase)
- [ ] Implement `getPostContent()` (green phase)
- [ ] Verify tests pass

- [ ] Write tests for `incrementViews()` (red phase)
- [ ] Implement `incrementViews()` (green phase)
- [ ] Verify tests pass

- [ ] Write tests for `incrementLikes()` (red phase)
- [ ] Implement `incrementLikes()` (green phase)
- [ ] Verify tests pass

- [ ] Write tests for error handling in API client (red phase)
- [ ] Implement error handling (green phase)
- [ ] Verify all API client tests pass

---

## Phase 4: S3 Helper Function

- [ ] Write tests for `getObject()` S3 helper (red phase)
- [ ] Add `getObject()` to `src/lib/s3.ts` (green phase)
- [ ] Verify tests pass
- [ ] Test stream-to-string conversion
- [ ] Test error handling for missing objects

---

## Phase 5: Content Endpoint

- [ ] Write tests for `GET /api/posts/[slug]/content` endpoint (red phase)
- [ ] Create `src/routes/api/posts/[slug]/content/+server.ts` (green phase)
- [ ] Verify tests pass
- [ ] Test published post content retrieval
- [ ] Test 404 for unpublished posts
- [ ] Test 404 for non-existent posts
- [ ] Test 404 for missing S3 objects
- [ ] Test cache headers

---

## Phase 6: Homepage Load Function

- [ ] Write tests for homepage load function (red phase)
- [ ] Create `src/routes/+page.server.ts` with load function (green phase)
- [ ] Verify tests pass
- [ ] Test post fetching
- [ ] Test pinned/recent separation
- [ ] Test error handling
- [ ] Test post transformation

---

## Phase 7: Post Page Load Function

- [ ] Write tests for post page load function (red phase)
- [ ] Create `src/routes/blog/[slug]/+page.server.ts` with load function (green phase)
- [ ] Verify tests pass
- [ ] Test metadata fetching
- [ ] Test content fetching
- [ ] Test markdown rendering
- [ ] Test 404 handling
- [ ] Test readTime calculation

---

## Phase 8: Homepage Component Update

- [ ] Write tests for updated homepage component (red phase)
- [ ] Update `src/routes/+page.svelte` to use load data (green phase)
- [ ] Verify tests pass
- [ ] Remove mock data imports
- [ ] Add PageData type import
- [ ] Change navigation from `post.id` to `post.slug`
- [ ] Test empty state handling
- [ ] Test post rendering from real data

---

## Phase 9: Post Page Component Update

- [ ] Write tests for updated post page component (red phase)
- [ ] Update `src/routes/blog/[slug]/+page.svelte` (green phase)
- [ ] Verify tests pass
- [ ] Add PageData type import
- [ ] Add view tracking on mount
- [ ] Add localStorage like check
- [ ] Implement `handleLike()` function
- [ ] Test view tracking fires
- [ ] Test like button integration
- [ ] Test localStorage persistence

---

## Phase 10: ThumbButton Component Update

- [ ] Write tests for ThumbButton onclick handler (red phase)
- [ ] Add `onclick` prop to `src/lib/components/ui/ThumbButton.svelte` (green phase)
- [ ] Verify tests pass
- [ ] Test button disabled when liked
- [ ] Test keyboard accessibility
- [ ] Test ARIA attributes

---

## Phase 11: Mock Data Migration

- [ ] Move `src/lib/data/posts.ts` to `src/lib/data/posts.mock.ts`
- [ ] Update test imports to use `.mock.ts`
- [ ] Verify no production code imports mock data
- [ ] Verify all tests still pass with mock data

---

## Phase 12: Integration Testing

- [ ] Write end-to-end test for homepage flow (red phase)
- [ ] Verify homepage loads and displays posts (green phase)
- [ ] Write end-to-end test for post page flow (red phase)
- [ ] Verify post page loads and renders content (green phase)
- [ ] Write end-to-end test for like functionality (red phase)
- [ ] Verify like button works end-to-end (green phase)
- [ ] Test navigation from homepage to post page
- [ ] Test 404 handling for invalid slugs
- [ ] Verify all integration tests pass

---

## Phase 13: Final Verification

- [ ] Run full test suite: `npm test`
- [ ] Verify all tests pass (0 failures)
- [ ] Run type check: `npm run check`
- [ ] Verify no TypeScript errors
- [ ] Manual test: Load homepage in browser
- [ ] Manual test: Navigate to individual post
- [ ] Manual test: Like a post (check localStorage)
- [ ] Manual test: Refresh page (like state persists)
- [ ] Manual test: Test 404 page for invalid slug
- [ ] Check browser console for errors (should be clean)
- [ ] Verify view counts increment in database
- [ ] Verify like counts increment in database

---

## Completion Criteria

All checkboxes above must be checked, with tests passing at each phase. The system must:

1. Display real posts from database on homepage
2. Render markdown content from S3 on post pages
3. Track views and likes via API
4. Persist like state in localStorage
5. Handle errors gracefully without crashing
6. Maintain type safety across the stack
7. Have >85% test coverage for new code
8. Pass all TypeScript type checks
9. Work correctly in manual browser testing
