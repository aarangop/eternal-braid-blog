# Tasks: API Layer

**Contract Reference:** `specifications/03_api_layer/contract.md`

---

## Phase 1: Validation Schemas and Types

- [ ] Write tests for createPostSchema validation (red phase)
- [ ] Implement createPostSchema in src/lib/schemas/api.ts (green phase)
- [ ] Verify createPostSchema tests pass
- [ ] Write tests for updatePostSchema validation (red phase)
- [ ] Implement updatePostSchema in src/lib/schemas/api.ts (green phase)
- [ ] Verify updatePostSchema tests pass
- [ ] Write tests for patchPostSchema validation (red phase)
- [ ] Implement patchPostSchema in src/lib/schemas/api.ts (green phase)
- [ ] Verify patchPostSchema tests pass
- [ ] Write tests for listPostsQuerySchema validation (red phase)
- [ ] Implement listPostsQuerySchema in src/lib/schemas/api.ts (green phase)
- [ ] Verify listPostsQuerySchema tests pass
- [ ] Write tests for response schemas (red phase)
- [ ] Implement all response schemas in src/lib/schemas/api.ts (green phase)
- [ ] Verify response schema tests pass
- [ ] Export all TypeScript types from schemas (green phase)
- [ ] Verify TypeScript compilation with strict mode

---

## Phase 2: Service Layer

### Posts Service

- [ ] Write tests for listPosts function (red phase)
  - [ ] Test: returns published posts only by default
  - [ ] Test: can include unpublished posts
  - [ ] Test: filters by tag
  - [ ] Test: respects limit and offset
  - [ ] Test: returns posts with stats and tags
- [ ] Implement listPosts in src/lib/services/posts.ts (green phase)
- [ ] Verify listPosts tests pass
- [ ] Write tests for getPostBySlug function (red phase)
  - [ ] Test: returns published post
  - [ ] Test: rejects unpublished post by default
  - [ ] Test: can return unpublished post
  - [ ] Test: returns 404 for non-existent
- [ ] Implement getPostBySlug in src/lib/services/posts.ts (green phase)
- [ ] Verify getPostBySlug tests pass
- [ ] Write tests for createPost function (red phase)
  - [ ] Test: creates post with generated s3Key
  - [ ] Test: initializes stats to zero
  - [ ] Test: associates tags
  - [ ] Test: rejects duplicate slug
- [ ] Implement createPost in src/lib/services/posts.ts (green phase)
- [ ] Verify createPost tests pass
- [ ] Write tests for updatePost function (red phase)
  - [ ] Test: replaces all fields
  - [ ] Test: replaces tags
  - [ ] Test: returns error for non-existent post
- [ ] Implement updatePost in src/lib/services/posts.ts (green phase)
- [ ] Verify updatePost tests pass
- [ ] Write tests for patchPost function (red phase)
  - [ ] Test: updates only provided fields
  - [ ] Test: can update tags independently
  - [ ] Test: returns error for non-existent post
- [ ] Implement patchPost in src/lib/services/posts.ts (green phase)
- [ ] Verify patchPost tests pass
- [ ] Write tests for deletePost function (red phase)
  - [ ] Test: removes post and cascades
  - [ ] Test: returns error for non-existent post
- [ ] Implement deletePost in src/lib/services/posts.ts (green phase)
- [ ] Verify deletePost tests pass
- [ ] Write tests for upsertPost function (red phase)
  - [ ] Test: creates new post if not exists
  - [ ] Test: updates existing post if exists
- [ ] Implement upsertPost in src/lib/services/posts.ts (green phase)
- [ ] Verify upsertPost tests pass

### Stats Service

- [ ] Write tests for incrementViews function (red phase)
  - [ ] Test: increments by 1
  - [ ] Test: is atomic
  - [ ] Test: returns error for non-existent post
- [ ] Implement incrementViews in src/lib/services/stats.ts (green phase)
- [ ] Verify incrementViews tests pass
- [ ] Write tests for incrementLikes function (red phase)
  - [ ] Test: increments by 1
  - [ ] Test: is atomic
  - [ ] Test: returns error for non-existent post
- [ ] Implement incrementLikes in src/lib/services/stats.ts (green phase)
- [ ] Verify incrementLikes tests pass

### Tags Service

- [ ] Write tests for listTags function (red phase)
  - [ ] Test: returns tags with post counts
  - [ ] Test: filters to published posts
  - [ ] Test: can include unpublished posts
  - [ ] Test: excludes tags with zero posts
- [ ] Implement listTags in src/lib/services/tags.ts (green phase)
- [ ] Verify listTags tests pass

---

## Phase 3: Authentication Middleware

- [ ] Write tests for validateSession middleware (red phase)
  - [ ] Test: rejects missing cookie
  - [ ] Test: accepts stub session
  - [ ] Test: attaches user to locals
- [ ] Implement validateSession in src/lib/middleware/auth.ts (green phase)
- [ ] Verify validateSession tests pass
- [ ] Write tests for validateApiKey middleware (red phase)
  - [ ] Test: rejects missing Authorization header
  - [ ] Test: rejects invalid format
  - [ ] Test: accepts valid key
  - [ ] Test: rejects invalid key
- [ ] Implement validateApiKey in src/lib/middleware/auth.ts (green phase)
- [ ] Verify validateApiKey tests pass
- [ ] Add App.Locals type augmentation (green phase)

---

## Phase 4: Public API Endpoints

### GET /api/posts

- [ ] Write tests for GET /api/posts endpoint (red phase)
  - [ ] Test: returns published posts
  - [ ] Test: filters by tag
  - [ ] Test: respects limit and offset
  - [ ] Test: validates query params
- [ ] Implement GET /api/posts in src/routes/api/posts/+server.ts (green phase)
- [ ] Verify GET /api/posts tests pass

### GET /api/posts/[slug]

- [ ] Write tests for GET /api/posts/[slug] endpoint (red phase)
  - [ ] Test: returns published post
  - [ ] Test: returns 404 for unpublished
  - [ ] Test: returns 404 for non-existent
- [ ] Implement GET /api/posts/[slug] in src/routes/api/posts/[slug]/+server.ts (green phase)
- [ ] Verify GET /api/posts/[slug] tests pass

### POST /api/posts/[slug]/view

- [ ] Write tests for POST /api/posts/[slug]/view endpoint (red phase)
  - [ ] Test: increments views
  - [ ] Test: returns 404 for non-existent
- [ ] Implement POST /api/posts/[slug]/view in src/routes/api/posts/[slug]/view/+server.ts (green phase)
- [ ] Verify POST /api/posts/[slug]/view tests pass

### POST /api/posts/[slug]/like

- [ ] Write tests for POST /api/posts/[slug]/like endpoint (red phase)
  - [ ] Test: increments likes
  - [ ] Test: returns 404 for non-existent
- [ ] Implement POST /api/posts/[slug]/like in src/routes/api/posts/[slug]/like/+server.ts (green phase)
- [ ] Verify POST /api/posts/[slug]/like tests pass

### GET /api/tags

- [ ] Write tests for GET /api/tags endpoint (red phase)
  - [ ] Test: returns tags with counts
  - [ ] Test: excludes empty tags
- [ ] Implement GET /api/tags in src/routes/api/tags/+server.ts (green phase)
- [ ] Verify GET /api/tags tests pass

### GET /api/tags/[tag]

- [ ] Write tests for GET /api/tags/[tag] endpoint (red phase)
  - [ ] Test: returns posts for tag
  - [ ] Test: returns empty for non-existent tag
- [ ] Implement GET /api/tags/[tag] in src/routes/api/tags/[tag]/+server.ts (green phase)
- [ ] Verify GET /api/tags/[tag] tests pass

---

## Phase 5: Admin API Endpoints

### POST /api/admin/posts

- [ ] Write tests for POST /api/admin/posts endpoint (red phase)
  - [ ] Test: requires auth
  - [ ] Test: creates post
  - [ ] Test: validates request body
  - [ ] Test: rejects duplicate slug
- [ ] Implement POST /api/admin/posts in src/routes/api/admin/posts/+server.ts (green phase)
- [ ] Verify POST /api/admin/posts tests pass

### PUT /api/admin/posts/[slug]

- [ ] Write tests for PUT /api/admin/posts/[slug] endpoint (red phase)
  - [ ] Test: requires auth
  - [ ] Test: updates post
  - [ ] Test: validates request body
  - [ ] Test: returns 404 for non-existent
- [ ] Implement PUT in src/routes/api/admin/posts/[slug]/+server.ts (green phase)
- [ ] Verify PUT tests pass

### PATCH /api/admin/posts/[slug]

- [ ] Write tests for PATCH /api/admin/posts/[slug] endpoint (red phase)
  - [ ] Test: requires auth
  - [ ] Test: partially updates post
  - [ ] Test: validates at least one field
  - [ ] Test: returns 404 for non-existent
- [ ] Implement PATCH in src/routes/api/admin/posts/[slug]/+server.ts (green phase)
- [ ] Verify PATCH tests pass

### DELETE /api/admin/posts/[slug]

- [ ] Write tests for DELETE /api/admin/posts/[slug] endpoint (red phase)
  - [ ] Test: requires auth
  - [ ] Test: deletes post
  - [ ] Test: returns 404 for non-existent
- [ ] Implement DELETE in src/routes/api/admin/posts/[slug]/+server.ts (green phase)
- [ ] Verify DELETE tests pass

---

## Phase 6: MCP/API Key Endpoints

### GET /api/v1/posts

- [ ] Write tests for GET /api/v1/posts endpoint (red phase)
  - [ ] Test: requires API key
  - [ ] Test: rejects invalid API key
  - [ ] Test: returns all posts including drafts
  - [ ] Test: can filter by published
- [ ] Implement GET /api/v1/posts in src/routes/api/v1/posts/+server.ts (green phase)
- [ ] Verify GET /api/v1/posts tests pass

### POST /api/v1/posts

- [ ] Write tests for POST /api/v1/posts endpoint (red phase)
  - [ ] Test: requires API key
  - [ ] Test: creates new post
  - [ ] Test: updates existing post (upsert)
  - [ ] Test: validates request body
- [ ] Implement POST /api/v1/posts in src/routes/api/v1/posts/+server.ts (green phase)
- [ ] Verify POST /api/v1/posts tests pass

### GET /api/v1/posts/[slug]

- [ ] Write tests for GET /api/v1/posts/[slug] endpoint (red phase)
  - [ ] Test: requires API key
  - [ ] Test: returns unpublished posts
  - [ ] Test: returns 404 for non-existent
- [ ] Implement GET /api/v1/posts/[slug] in src/routes/api/v1/posts/[slug]/+server.ts (green phase)
- [ ] Verify GET /api/v1/posts/[slug] tests pass

### DELETE /api/v1/posts/[slug]

- [ ] Write tests for DELETE /api/v1/posts/[slug] endpoint (red phase)
  - [ ] Test: requires API key
  - [ ] Test: deletes post
  - [ ] Test: returns 404 for non-existent
- [ ] Implement DELETE /api/v1/posts/[slug] in src/routes/api/v1/posts/[slug]/+server.ts (green phase)
- [ ] Verify DELETE /api/v1/posts/[slug] tests pass

---

## Phase 7: Integration Tests

- [ ] Create test database setup utilities (green phase)
- [ ] Create test data fixtures and helpers (green phase)
- [ ] Verify all schema validation tests pass
- [ ] Verify all service layer tests pass
- [ ] Verify all middleware tests pass
- [ ] Verify all public API endpoint tests pass
- [ ] Verify all admin API endpoint tests pass
- [ ] Verify all MCP API endpoint tests pass
- [ ] Run full test suite and confirm >90% coverage
- [ ] Fix any flaky or failing tests

---

## Phase 8: Documentation and Examples

- [ ] Add JSDoc comments to all schemas (green phase)
- [ ] Add JSDoc comments to all service functions (green phase)
- [ ] Add JSDoc comments to all middleware functions (green phase)
- [ ] Update .env.example with API_KEY (green phase)
- [ ] Update README with API usage section (green phase)
- [ ] Create API reference documentation (green phase)
- [ ] Add request/response examples for each endpoint (green phase)
- [ ] Add frontend integration examples (green phase)
- [ ] Verify TypeScript compilation and exports

---

## Final Validation

- [ ] All tests pass consistently
- [ ] Test coverage >90% for API layer
- [ ] TypeScript compiles with no errors in strict mode
- [ ] All endpoints accessible and return correct responses
- [ ] Authentication checks work correctly
- [ ] Database operations verified through endpoints
- [ ] All validation errors return clear messages
- [ ] Documentation complete and accurate
- [ ] Code formatted and linted
- [ ] Ready for Auditor review
