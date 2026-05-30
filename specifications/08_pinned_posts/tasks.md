# Tasks: Pinned Posts

TDD order: schema → migration (manual) → API schemas → service → adapter → tests green.

---

## Phase 1 — DB Schema

- [ ] Write unit test: `src/lib/db/schema.ts` exports a `posts` table whose Drizzle inferred type includes `pinned: boolean` (red phase)
  - File: `tests/unit/db/schema.test.ts` (or equivalent schema smoke test)
  - Assert: `typeof posts.$inferSelect.pinned` resolves to `boolean`
- [ ] Add `pinned: boolean('pinned').notNull().default(false)` to the `posts` pgTable in `src/lib/db/schema.ts` (green phase)
- [ ] Verify schema test passes

---

## Phase 2 — Drizzle Migration (manual steps, not a test task)

- [ ] Run `npx drizzle-kit generate` — verify a new migration file appears in `drizzle/migrations/`
- [ ] Run `npx drizzle-kit migrate` — verify the migration applies cleanly to the target database
- [ ] Confirm `posts` table has `pinned` column with `DEFAULT false` (e.g., via Drizzle Studio or `psql`)

---

## Phase 3 — API Schemas (red phase)

- [ ] Write tests for updated `postResponseSchema` (red phase)
  - File: `tests/integration/schemas/api.test.ts` (or add to existing schema test file)
  - Test: parsing a response object with `pinned: true` succeeds and `pinned` is in the parsed output
  - Test: parsing a response object without `pinned` field fails validation
- [ ] Write tests for updated `createPostSchema` (red phase)
  - Test: `{ slug, title, pinned: true, ... }` parses correctly with `pinned: true`
  - Test: omitting `pinned` defaults to `false`
- [ ] Write tests for updated `updatePostSchema` (red phase)
  - Test: `{ title, published, pinned: true, tags: [] }` is valid
  - Test: omitting `pinned` from a PUT body fails (field is required)
- [ ] Write tests for updated `patchPostSchema` (red phase)
  - Test: `{ pinned: true }` is valid (single field patch)
  - Test: `{ pinned: false }` is valid
  - Test: `{}` (empty body) remains invalid (existing `.refine` check)
- [ ] Add `pinned: z.boolean().default(false)` to `createPostSchema` in `src/lib/schemas/api.ts` (green phase)
- [ ] Add `pinned: z.boolean()` to `updatePostSchema` (green phase)
- [ ] Add `pinned: z.boolean().optional()` to `patchPostSchema` (green phase)
- [ ] Add `pinned: z.boolean()` to `postResponseSchema` (green phase)
- [ ] Verify all schema tests pass

---

## Phase 4 — Service Layer (red phase)

- [ ] Write integration tests for `transformPostToResponse` including `pinned` (red phase)
  - File: `tests/integration/services/posts.test.ts` (or add to existing service test)
  - Test: insert a post with `pinned: true` → `transformPostToResponse` returns `pinned: true`
  - Test: insert a post with `pinned: false` → returns `pinned: false`
- [ ] Write integration tests for `createPost` with `pinned` (red phase)
  - Test: `createPost({ ..., pinned: true })` → returned `PostResponse.pinned === true`
  - Test: `createPost({ ..., pinned: false })` → returned `PostResponse.pinned === false`
- [ ] Write integration tests for `updatePost` with `pinned` (red phase)
  - Test: create post with `pinned: false`, then `updatePost(slug, { ..., pinned: true })` → response `pinned === true`
- [ ] Write integration tests for `patchPost` with `pinned` (red phase)
  - Test: create post with `pinned: false`, `patchPost(slug, { pinned: true })` → response `pinned === true`
  - Test: create post with `pinned: true`, `patchPost(slug, { title: 'X' })` → response `pinned === true` (unchanged)
- [ ] Add `pinned: post.pinned` to `transformPostToResponse` return object in `src/lib/services/posts.ts` (green phase)
- [ ] Add `pinned: data.pinned` to `db.insert` values in `createPost` (green phase)
- [ ] Add `pinned: data.pinned` to `db.update` set object in `updatePost` (green phase)
- [ ] Add `if (data.pinned !== undefined) updateData.pinned = data.pinned;` to `patchPost` (green phase)
- [ ] Verify all service layer tests pass

---

## Phase 5 — Adapter (red phase)

- [ ] Write unit tests for the updated adapter (red phase)
  - File: `tests/unit/adapters/post.test.ts`
  - Delete `describe('isPinned', ...)` block (the function will not exist)
  - Update `mockPostResponse` fixture to include `pinned: false`
  - Delete test: `'should set pinned flag correctly'` (slug-based)
  - Add test: `'should read pinned from PostResponse, not slug'`
    - Input A: `{ ...mockPostResponse, slug: 'lump-of-matter', pinned: false }` → `result.pinned === false`
    - Input B: `{ ...mockPostResponse, slug: 'some-unknown-slug', pinned: true }` → `result.pinned === true`
- [ ] Remove `isPinned` function from `src/lib/adapters/post.ts` (green phase)
- [ ] Replace `pinned: isPinned(postResponse.slug)` with `pinned: postResponse.pinned` in `postResponseToPost` (green phase)
- [ ] Verify adapter tests pass

---

## Phase 6 — Integration Tests: Public API (red phase)

- [ ] Write / update tests in `tests/integration/api/public.test.ts` (red phase)
  - Update all `db.insert(posts)` calls to include `pinned` field
  - Add test: `'includes pinned field in list response'` (see contract §7.2)
  - Add test: `'includes pinned field in single post response'` (see contract §7.2)
- [ ] Verify these tests pass after Phase 3–5 changes (green phase — no new production code needed)

---

## Phase 7 — Integration Tests: Admin API (red phase)

- [ ] Write / update tests in `tests/integration/api/admin.test.ts` (red phase)
  - Update existing `db.insert(posts)` calls to include `pinned: false`
  - Add test: `'creates post with pinned: true'` (see contract §7.3)
  - Add test: `'creates post with pinned defaulting to false'` (see contract §7.3)
  - Add test: `'updates pinned flag via PUT'` (see contract §7.3)
  - Add test: `'updates pinned flag via PATCH'` (see contract §7.3)
  - Add test: `'leaves pinned unchanged when not provided in PATCH'` (see contract §7.3)
- [ ] Verify these tests pass (green phase — production code already updated in Phase 4)

---

## Phase 8 — Integration Tests: V1 (MCP) API (red phase)

- [ ] Write / update tests in `tests/integration/api/v1.test.ts` (red phase)
  - Add test: `'upsert creates post with pinned: true'` (see contract §7.4)
  - Add test: `'upsert defaults pinned to false when omitted'` (see contract §7.4)
- [ ] Verify these tests pass (green phase)

---

## Phase 9 — Integration Tests: Homepage Load (red phase)

- [ ] Update `tests/integration/load/homepage.test.ts` (red phase)
  - Update `vi.mock('$lib/adapters/post', ...)` to read `pinned: postResponse.pinned` instead of slug matching (see contract §7.5)
  - Add `pinned` field to all mock `PostResponse` objects in the file
  - Update `'should separate pinned from recent posts'` to use explicit `pinned: true/false` values
- [ ] Verify all homepage load tests pass (green phase)

---

## Phase 10 — Full Suite Verification

- [ ] Run `npm run test:unit` — all tests pass
- [ ] Run `npm run test:integration` — all tests pass
- [ ] Run `npm run check` — no TypeScript errors
- [ ] Confirm `isPinned` does not appear anywhere in `src/` (`grep -r 'isPinned' src/` returns nothing)
