# Roadmap: Frontend-Backend Integration

## Step 1: Type Definitions and Adapters

**Done when:**
- [ ] Frontend `Post` interface documented with field mappings
- [ ] Adapter function `postResponseToPost()` written and typed
- [ ] Helper functions for read time calculation and date formatting exist
- [ ] Markdown fetch helper function defined

## Step 2: Homepage Integration

**Done when:**
- [ ] `src/routes/+page.server.ts` created with load function
- [ ] Load function fetches published posts from `/api/posts`
- [ ] `PostResponse[]` transformed to `Post[]`
- [ ] Homepage component receives real data via `export let data`
- [ ] Loading and error states handled in layout

## Step 3: Individual Post Page Integration

**Done when:**
- [ ] `src/routes/blog/[slug]/+page.server.ts` created with load function
- [ ] Load function fetches post metadata from `/api/posts/[slug]`
- [ ] Load function fetches markdown content from backend (new endpoint or S3 helper)
- [ ] Markdown rendered to HTML using `marked` or `remark`
- [ ] Post component receives post data and rendered HTML body
- [ ] 404 handling for non-existent or unpublished posts

## Step 4: Engagement Tracking

**Done when:**
- [ ] View count increments on post page mount via `POST /api/posts/[slug]/view`
- [ ] Like button calls `POST /api/posts/[slug]/like` when clicked
- [ ] Like state persists in localStorage to prevent duplicate likes (frontend only)
- [ ] Stats displayed on post pages (optional: show view/like counts)

## Step 5: Markdown Content Endpoint

**Done when:**
- [ ] `GET /api/posts/[slug]/content` endpoint created
- [ ] Endpoint fetches markdown from S3 using `s3Key` from post metadata
- [ ] Raw markdown returned with `Content-Type: text/markdown`
- [ ] Error handling for missing S3 objects
- [ ] Public access (no auth required for published posts)

## Step 6: Cleanup and Testing

**Done when:**
- [ ] Mock data file `src/lib/data/posts.ts` moved to `src/lib/data/posts.mock.ts` for tests
- [ ] All components tested with real API data
- [ ] Error boundary components handle API failures gracefully
- [ ] Type safety verified across all transformations
- [ ] No TypeScript errors in frontend code
