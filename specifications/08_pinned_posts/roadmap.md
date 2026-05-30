# Roadmap: Pinned Posts

## Step 1 — DB Schema

Add `pinned` column to the `posts` Drizzle schema.

**Done when:**
- `src/lib/db/schema.ts` contains `pinned: boolean('pinned').notNull().default(false)` in the `posts` pgTable definition
- `Post` and `InsertPost` inferred types include `pinned: boolean`

---

## Step 2 — Drizzle Migration (manual)

Generate and apply the migration.

**Done when:**
- `npx drizzle-kit generate` produces a new migration file in `drizzle/migrations/`
- `npx drizzle-kit migrate` applies it to the target database without error
- The live `posts` table has a `pinned` column with `DEFAULT false`

---

## Step 3 — API Schemas

Update the four Zod schemas in `src/lib/schemas/api.ts` so `pinned` is part of request and response contracts.

**Done when:**
- `postResponseSchema` includes `pinned: z.boolean()`
- `createPostSchema` includes `pinned: z.boolean().default(false)`
- `updatePostSchema` includes `pinned: z.boolean()`
- `patchPostSchema` includes `pinned: z.boolean().optional()`
- Derived TypeScript types (`PostResponse`, `CreatePostRequest`, etc.) automatically include `pinned`

---

## Step 4 — Service Layer

Verify `pinned` flows through reads and is written on create/update/patch.

**Done when:**
- `transformPostToResponse` returns `pinned: post.pinned` in the response object
- `createPost` passes `pinned: data.pinned` to the `db.insert` call
- `updatePost` includes `pinned: data.pinned` in the `db.update` set object
- `patchPost` conditionally includes `pinned` in the update object when `data.pinned !== undefined`
- `upsertPost` passes `pinned` through to `createPost` / `updatePost`

---

## Step 5 — Adapter

Remove `isPinned()` and read `pinned` from the API response.

**Done when:**
- `isPinned()` function is removed from `src/lib/adapters/post.ts`
- `postResponseToPost()` sets `pinned: postResponse.pinned` (not `isPinned(postResponse.slug)`)
- No remaining import or reference to `isPinned` anywhere in `src/`

---

## Step 6 — Tests (red then green)

Write failing tests first, then make them pass.

**Done when:**
- Unit test: `isPinned` describe block removed from `tests/unit/adapters/post.test.ts`
- Unit test: `postResponseToPost` tests read `pinned` from the `PostResponse` object, not the slug
- Integration test: `public.test.ts` inserts posts with explicit `pinned` values and asserts the field appears in responses
- Integration test: `admin.test.ts` asserts `pinned` is accepted in create/update/patch request bodies and reflected in responses
- Integration test: `v1.test.ts` asserts `pinned` is accepted in upsert request body and reflected in responses
- Integration test: `load/homepage.test.ts` mock `PostResponse` objects include `pinned` and the correct posts end up in `pinned` vs `recent`
- All tests pass with zero failures
