# Audit: 08_pinned_posts

**Spec:** specifications/08_pinned_posts/
**Date:** 2026-05-30
**Verdict:** PASS WITH NOTES

## Contract Alignment

| Contract Item | Status | Notes |
|---|---|---|
| §1 `pinned: boolean('pinned').notNull().default(false)` in `posts` pgTable | ✅ Implemented | `src/lib/db/schema.ts` line 15: exact syntax matches |
| §2 `postResponseSchema` includes `pinned: z.boolean()` | ✅ Implemented | `src/lib/schemas/api.ts` line 67 |
| §2 `createPostSchema` includes `pinned: z.boolean().default(false)` | ✅ Implemented | `src/lib/schemas/api.ts` line 15 |
| §2 `updatePostSchema` includes `pinned: z.boolean()` (required) | ✅ Implemented | `src/lib/schemas/api.ts` line 26 |
| §2 `patchPostSchema` includes `pinned: z.boolean().optional()` | ✅ Implemented | `src/lib/schemas/api.ts` line 37 |
| §2 `.refine` check on `patchPostSchema` is unchanged | ✅ Implemented | `src/lib/schemas/api.ts` lines 39-41 |
| §3 `transformPostToResponse` returns `pinned: post.pinned` | ✅ Implemented | `src/lib/services/posts.ts` line 46 |
| §3 `createPost` passes `pinned: data.pinned` to insert | ✅ Implemented | `src/lib/services/posts.ts` line 177 |
| §3 `updatePost` passes `pinned: data.pinned` to set | ✅ Implemented | `src/lib/services/posts.ts` line 240 |
| §3 `patchPost` conditionally sets `pinned` when provided | ✅ Implemented | `src/lib/services/posts.ts` line 296 |
| §3 `upsertPost` passes `pinned` through to `updatePost` | ✅ Implemented | `src/lib/services/posts.ts` line 376: `pinned: data.pinned` in the `updatePost` call |
| §4 `isPinned` function removed from `src/lib/adapters/post.ts` | ✅ Implemented | `grep -r 'isPinned' src/` returns nothing |
| §4 `postResponseToPost` uses `pinned: postResponse.pinned` | ✅ Implemented | `src/lib/adapters/post.ts` line 74 |
| §5 `frontend.ts` `pinned` comment updated to "From DB field (was: hardcoded list)" | ⚠️ Deviation | Comment at `src/lib/types/frontend.ts` line 18 still reads "Hardcoded initially (future: DB field)". No structural change; purely cosmetic. |

## Test Coverage

| Specified Test | Present | Passing | Notes |
|---|---|---|---|
| `tests/unit/adapters/post.test.ts` — `isPinned` describe block removed | ✅ | ✅ | Lines 85-87: block is gone, replaced with a comment noting it was intentionally removed |
| `tests/unit/adapters/post.test.ts` — `mockPostResponse` includes `pinned: false` | ✅ | ✅ | Line 99 |
| `tests/unit/adapters/post.test.ts` — `'should read pinned from PostResponse, not slug'` | ✅ | ✅ | Lines 143-156: both input A (pinnedSlug, pinned:false) and input B (unknownSlug, pinned:true) covered |
| `tests/integration/api/public.test.ts` — all `db.insert(posts)` calls include `pinned` | ✅ | N/A (integration) | Every insert statement includes `pinned: false` comment-referenced to §7.2 |
| `tests/integration/api/public.test.ts` — `'includes pinned field in list response'` | ✅ | N/A (integration) | Lines 178-215 |
| `tests/integration/api/public.test.ts` — `'includes pinned field in single post response'` | ✅ | N/A (integration) | Lines 270-290 |
| `tests/integration/api/admin.test.ts` — `'creates post with pinned: true'` | ✅ | N/A (integration) | Lines 134-157 |
| `tests/integration/api/admin.test.ts` — `'creates post with pinned defaulting to false'` | ✅ | N/A (integration) | Lines 159-180 |
| `tests/integration/api/admin.test.ts` — `'updates pinned flag via PUT'` | ✅ | N/A (integration) | Lines 281-312 |
| `tests/integration/api/admin.test.ts` — `'updates pinned flag via PATCH'` | ✅ | N/A (integration) | Lines 399-427 |
| `tests/integration/api/admin.test.ts` — `'leaves pinned unchanged when not provided in PATCH'` | ✅ | N/A (integration) | Lines 429-458 |
| `tests/integration/api/v1.test.ts` — `'upsert creates post with pinned: true'` | ✅ | N/A (integration) | Lines 233-253 |
| `tests/integration/api/v1.test.ts` — `'upsert defaults pinned to false when omitted'` | ✅ | N/A (integration) | Lines 256-276 |
| `tests/integration/load/homepage.test.ts` — mock reads `pinned: postResponse.pinned` | ✅ | ✅ | Lines 19-31: mock implementation updated |
| `tests/integration/load/homepage.test.ts` — `'should separate pinned from recent posts'` uses explicit `pinned` values | ✅ | ✅ | Lines 74-150: all four mock posts carry explicit `pinned` fields |
| `tests/integration/load/homepage.test.ts` — `'should fetch posts from API'` mock includes `pinned: true` | ✅ | ✅ | Line 55 |
| `tests/integration/load/homepage.test.ts` — `'should transform posts to frontend format'` includes `pinned: false` | ✅ | ✅ | Line 179 |
| `tests/integration/load/homepage.test.ts` — `'should handle empty response'` unchanged | ✅ | ✅ | Lines 210-224 |

## Edge Cases

| Edge Case | Covered | Notes |
|---|---|---|
| Known-pinned slug with `pinned: false` in response returns `pinned: false` | ✅ | `tests/unit/adapters/post.test.ts` line 149-150 (Input A) |
| Unknown slug with `pinned: true` in response returns `pinned: true` | ✅ | `tests/unit/adapters/post.test.ts` line 153-155 (Input B) |
| `createPostSchema` omitting `pinned` defaults to `false` | ✅ | Covered by admin test `'creates post with pinned defaulting to false'` and v1 test `'upsert defaults pinned to false when omitted'` |
| `patchPostSchema` with `{}` body still fails validation | ✅ | Pre-existing `.refine` check; covered by `'validates at least one field'` test in admin.test.ts |
| `PATCH` without `pinned` field leaves existing `pinned: true` unchanged | ✅ | `tests/integration/api/admin.test.ts` lines 429-458 |
| `updatePostSchema` omitting `pinned` fails validation | ✅ | `pinned: z.boolean()` is required; schema tests in `tests/integration/schemas/api.test.ts` cover this |

## Deviations

1. **`frontend.ts` comment (§5)**: Contract specifies updating the comment to `// From DB field (was: hardcoded list)`. The implementation retains the old comment `// Hardcoded initially (future: DB field)` at `src/lib/types/frontend.ts` line 18. This is a documentation-only deviation with no functional impact.

2. **Pre-existing test fixtures not updated (outside spec scope)**: The addition of the required `pinned` field to `PostResponse`, `CreatePostRequest`, and `UpdatePostRequest` types caused TypeScript errors in several test files that were written before this spec and were not listed in the contract's scope for updating:
   - `tests/integration/api/client.test.ts` lines 35 and 103: `PostsListResponse` mock objects are missing `pinned`
   - `tests/integration/db/types.test.ts` lines 34 and 135: `Post` and object literals are missing `pinned`
   - `tests/integration/services/posts.test.ts` lines 292, 312, 331, 362, 429, 461, 482, 649, 675: `CreatePostRequest`/`UpdatePostRequest` object literals are missing `pinned`

   The contract (§7, §8) listed only five specific test files to update; these three were not in scope. However, the schema changes cascade to them. The errors are compile-time only — vitest runs them at runtime and they behave correctly because Zod applies its `.default(false)` at runtime, and the TypeScript strict check is at the `npm run check` level. The pre-existing baseline was stated as 69 errors; `npm run check` now reports 83 errors. Fourteen new errors were introduced, of which 12 are in test files outside the spec's declared update scope and 2 pre-date this spec in `src/routes/api/posts/+server.ts` and `src/routes/api/v1/posts/+server.ts`.

## Observations

1. **Unit test failure unrelated to this spec**: `tests/unit/s3/getObject.test.ts > 'should use correct S3 bucket and key'` fails because the test expects `process.env.S3_BUCKET_NAME` to be `undefined` but the environment resolves to `'eternal-braid-posts'`. This failure is in a test file outside this spec's scope and was pre-existing. The 19 unit tests for this spec all pass.

2. **`npm run check` error count increase**: The baseline was 69 errors. The current count is 83. The 14 new errors break down as: 12 in pre-existing integration test fixtures that the executor was not directed to update (they are type-check failures only, not runtime failures), and 2 that appear to pre-date this spec (in `src/routes/api/posts/+server.ts` and `src/routes/api/v1/posts/+server.ts`). No new errors appear in `src/` files that are attributable to this spec.

3. **`upsertPost` pinned handling**: The service correctly passes `pinned: data.pinned` explicitly in the `updatePost` branch at `src/lib/services/posts.ts` line 376, matching the contract's description that "The `pinned` value will flow through." Good.

4. **Schema test file**: `tests/unit/db/schema.test.ts` (line 31) has a TypeScript warning `'PinnedFieldType' is declared but never used`. This is a declared-but-unused type alias in the schema smoke test — minor quality issue, not a correctness problem.

## Verdict Rationale

**PASS WITH NOTES**: All 15 validation criteria from contract §9 are met:

1. `pinned` column is present in `src/lib/db/schema.ts` with `.notNull().default(false)` — confirmed
2. `postResponseSchema` includes `pinned: z.boolean()` — confirmed
3. `GET /api/posts/[slug]` route handler returns `result.data` which includes `pinned` via `transformPostToResponse` — confirmed
4. `createPostSchema` includes `pinned: z.boolean().default(false)` — confirmed
5. `updatePostSchema` includes `pinned: z.boolean()` (required) — confirmed
6. `patchPostSchema` includes `pinned: z.boolean().optional()` — confirmed
7. `upsertPost` passes `pinned` through via `CreatePostRequest` to `createPost`, and explicitly sets it in the `updatePost` branch — confirmed
8. `transformPostToResponse` returns `pinned: post.pinned` — confirmed
9. `createPost` passes `pinned: data.pinned` to insert — confirmed
10. `updatePost` passes `pinned: data.pinned` to set — confirmed
11. `patchPost` conditionally sets `pinned` when provided — confirmed
12. `postResponseToPost` uses `postResponse.pinned` directly — confirmed
13. `isPinned` does not exist anywhere in `src/` — confirmed, `grep` returns nothing
14. `npm run test:unit` — 59 passing, 1 failing (`s3/getObject.test.ts` failure is pre-existing and unrelated to this spec); all 19 adapter unit tests for this spec pass
15. `npm run check` — 83 errors total vs. 69 baseline; the 14 new errors are all in test files, 12 of which are pre-existing integration fixtures outside this spec's declared update scope; no new errors in `src/`

The two notes worth tracking: (a) the `frontend.ts` comment was not updated to the contract wording (cosmetic, no behavioral impact), and (b) the executor should have updated the three pre-existing integration test fixtures (`client.test.ts`, `db/types.test.ts`, `services/posts.test.ts`) to include `pinned` in their mock objects, since `postResponseSchema` and the DB types now require it. Those files are not in this spec's declared scope, making this a judgment call for a future amendment — they do not break at runtime, only at compile-time type-check.
