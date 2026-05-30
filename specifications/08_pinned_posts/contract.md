# Contract: Pinned Posts

**Amends:** Spec 04_frontend_backend_integration (adapter behaviour) and Spec 03_api_layer (schemas and service layer)

**References:**
- `src/lib/db/schema.ts` — Drizzle schema (spec 02_database_setup)
- `src/lib/schemas/api.ts` — Zod schemas (spec 03_api_layer)
- `src/lib/services/posts.ts` — Service layer (spec 03_api_layer)
- `src/lib/adapters/post.ts` — Adapter (spec 04_frontend_backend_integration)

---

## 1. Database Schema Change

### File: `src/lib/db/schema.ts`

Add one column to the existing `posts` pgTable:

```typescript
pinned: boolean('pinned').notNull().default(false),
```

Full updated column list for `posts` (showing new column in context):

```typescript
export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  s3Key: text('s3_key').notNull(),
  published: boolean('published').notNull().default(false),
  pinned: boolean('pinned').notNull().default(false),   // NEW
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});
```

The inferred types `Post` and `InsertPost` will automatically gain `pinned: boolean`.

### Migration Approach

**Manual steps (not automated):**

```bash
npx drizzle-kit generate   # generates migration SQL in drizzle/migrations/
npx drizzle-kit migrate    # applies migration to Neon
```

The generated SQL will be equivalent to:

```sql
ALTER TABLE posts ADD COLUMN pinned BOOLEAN NOT NULL DEFAULT false;
```

Existing rows receive `pinned = false` by default.

---

## 2. API Schemas

### File: `src/lib/schemas/api.ts`

#### `postResponseSchema` — add field

```typescript
pinned: z.boolean(),
```

#### `createPostSchema` — add field

```typescript
pinned: z.boolean().default(false),
```

#### `updatePostSchema` — add field

```typescript
pinned: z.boolean(),
```

#### `patchPostSchema` — add field

```typescript
pinned: z.boolean().optional(),
```

The `.refine` check on `patchPostSchema` (at least one field provided) is unchanged.

#### Derived TypeScript Types

All four derived types gain the `pinned` field automatically:

```typescript
// PostResponse gains:   pinned: boolean
// CreatePostRequest gains: pinned: boolean  (defaulted to false)
// UpdatePostRequest gains: pinned: boolean
// PatchPostRequest gains:  pinned?: boolean
```

---

## 3. Service Layer

### File: `src/lib/services/posts.ts`

#### `transformPostToResponse`

Add `pinned` to the returned object:

```typescript
return {
  id: post.id,
  slug: post.slug,
  title: post.title,
  description: post.description,
  s3Key: post.s3Key,
  published: post.published,
  pinned: post.pinned,             // NEW
  createdAt: post.createdAt.toISOString(),
  updatedAt: post.updatedAt.toISOString(),
  stats: { ... },
  tags: postTagRows
};
```

#### `createPost`

Pass `pinned` to the insert:

```typescript
await db.insert(posts).values({
  slug: data.slug,
  title: data.title,
  description: data.description,
  s3Key,
  published: data.published,
  pinned: data.pinned             // NEW
}).returning();
```

#### `updatePost`

Include `pinned` in the set object:

```typescript
await db.update(posts).set({
  title: data.title,
  description: data.description,
  published: data.published,
  pinned: data.pinned,            // NEW
  updatedAt: new Date()
}).where(eq(posts.slug, slug)).returning();
```

#### `patchPost`

Include `pinned` in the conditional update builder:

```typescript
if (data.pinned !== undefined) updateData.pinned = data.pinned;
```

#### `upsertPost`

`upsertPost` delegates to `createPost` or `updatePost`; no signature change is needed. The `pinned` value will flow through because `CreatePostRequest` and `UpdatePostRequest` now carry it.

---

## 4. Adapter

### File: `src/lib/adapters/post.ts`

#### Remove `isPinned`

Delete the `isPinned` function entirely:

```typescript
// DELETE this function:
export function isPinned(slug: string): boolean {
  const pinnedSlugs = ['lump-of-matter', 'hofstadters-mirror', 'fugue-as-mind'];
  return pinnedSlugs.includes(slug);
}
```

#### Update `postResponseToPost`

Replace the call to `isPinned` with a direct read from the response:

```typescript
return {
  id: postResponse.id,
  slug: postResponse.slug,
  title: postResponse.title,
  dek: postResponse.description || '',
  date,
  short,
  readTime,
  pinned: postResponse.pinned,   // WAS: isPinned(postResponse.slug)
  stats: postResponse.stats,
  body: undefined
};
```

No other changes to `post.ts`.

---

## 5. Frontend Types

### File: `src/lib/types/frontend.ts`

The `Post.pinned` field is already declared as `pinned?: boolean`. Update the comment to reflect the field is now DB-backed:

```typescript
pinned?: boolean; // From DB field (was: hardcoded list)
```

No structural change.

---

## 6. Mock Data

### File: `src/lib/data/posts.mock.ts`

No changes required. The mock `POSTS` array already hardcodes `pinned: true` on three entries, which is correct for test fixtures.

---

## 7. Test Specifications

### 7.1 Unit Tests — Adapter

**File:** `tests/unit/adapters/post.test.ts`

All existing test cases for `calculateReadTime`, `formatDate`, and `getShortMonth` are unchanged.

**Remove describe block: `isPinned`**

The two test cases inside `describe('isPinned', ...)` must be deleted because the function no longer exists.

---

**Update describe block: `postResponseToPost`**

The shared `mockPostResponse` fixture must include `pinned: false` (it currently omits the field; the schema now requires it):

```typescript
const mockPostResponse: PostResponse = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  slug: 'test-post',
  title: 'Test Post',
  description: 'This is a test description',
  s3Key: 'posts/test-post.md',
  published: true,
  pinned: false,           // ADD
  createdAt: '2026-05-18T12:00:00Z',
  updatedAt: '2026-05-18T12:00:00Z',
  stats: { views: 100, likes: 50 },
  tags: [...]
};
```

**Remove test: `'should set pinned flag correctly'`**

This test calls `isPinned` implicitly via slug matching. Replace it with:

**Add test: `'should read pinned from PostResponse, not slug'`**

```
Test file: tests/unit/adapters/post.test.ts
Describe: postResponseToPost
Test name: 'should read pinned from PostResponse, not slug'
```

- Input A: `{ ...mockPostResponse, slug: 'lump-of-matter', pinned: false }`
  Expected: `result.pinned === false` (slug alone does not set pinned)
- Input B: `{ ...mockPostResponse, slug: 'some-unknown-slug', pinned: true }`
  Expected: `result.pinned === true` (pinned comes from the field, not the slug list)

---

### 7.2 Integration Tests — Public API

**File:** `tests/integration/api/public.test.ts`

All existing test cases are unchanged in structure; the DB inserts need `pinned` added.

**Update test: `'returns published posts'`**

When inserting posts, set `pinned` explicitly:

```typescript
await db.insert(posts).values({
  slug: 'public-post',
  title: 'Public Post',
  s3Key: 'posts/public-post.md',
  published: true,
  pinned: false         // ADD
})
```

**Add test: `'includes pinned field in list response'`**

```
Test file: tests/integration/api/public.test.ts
Describe: GET /api/posts
Test name: 'includes pinned field in list response'
```

- Insert one post with `pinned: true` and one with `pinned: false`
- Call `GET /api/posts`
- Assert the pinned post has `post.pinned === true` in the response
- Assert the unpinned post has `post.pinned === false` in the response

**Add test: `'includes pinned field in single post response'`**

```
Test file: tests/integration/api/public.test.ts
Describe: GET /api/posts/[slug]
Test name: 'includes pinned field in single post response'
```

- Insert a post with `pinned: true`
- Call `GET /api/posts/[slug]`
- Assert `data.pinned === true`

---

### 7.3 Integration Tests — Admin API

**File:** `tests/integration/api/admin.test.ts`

**Add test: `'creates post with pinned: true'`**

```
Test file: tests/integration/api/admin.test.ts
Describe: POST /api/admin/posts
Test name: 'creates post with pinned: true'
```

- Request body: `{ slug, title, published: false, pinned: true, tags: [] }`
- Assert response status is `201`
- Assert `data.pinned === true`

**Add test: `'creates post with pinned defaulting to false'`**

```
Test file: tests/integration/api/admin.test.ts
Describe: POST /api/admin/posts
Test name: 'creates post with pinned defaulting to false'
```

- Request body omits `pinned`
- Assert `data.pinned === false`

**Add test: `'PUT updates pinned flag'`**

```
Test file: tests/integration/api/admin.test.ts
Describe: PUT /api/admin/posts/[slug]
Test name: 'updates pinned flag via PUT'
```

- Create a post with `pinned: false`
- PUT with body `{ title, published, pinned: true, tags: [] }`
- Assert response `data.pinned === true`

**Add test: `'PATCH updates pinned flag'`**

```
Test file: tests/integration/api/admin.test.ts
Describe: PATCH /api/admin/posts/[slug]
Test name: 'updates pinned flag via PATCH'
```

- Create a post with `pinned: false`
- PATCH with body `{ pinned: true }`
- Assert response `data.pinned === true`

**Add test: `'PATCH leaves pinned unchanged when not provided'`**

```
Test file: tests/integration/api/admin.test.ts
Describe: PATCH /api/admin/posts/[slug]
Test name: 'leaves pinned unchanged when not provided in PATCH'
```

- Create a post with `pinned: true`
- PATCH with body `{ title: 'New Title' }` (no `pinned` field)
- Assert response `data.pinned === true` (unchanged)

---

### 7.4 Integration Tests — V1 (MCP) API

**File:** `tests/integration/api/v1.test.ts`

**Add test: `'upsert creates post with pinned: true'`**

```
Test file: tests/integration/api/v1.test.ts
Describe: POST /api/v1/posts
Test name: 'upsert creates post with pinned: true'
```

- Request body: `{ slug, title, published: false, pinned: true, tags: [], content: '...' }`
- Assert response includes `pinned: true`

**Add test: `'upsert defaults pinned to false when omitted'`**

```
Test file: tests/integration/api/v1.test.ts
Describe: POST /api/v1/posts
Test name: 'upsert defaults pinned to false when omitted'
```

- Request body omits `pinned`
- Assert response includes `pinned: false`

---

### 7.5 Integration Tests — Homepage Load

**File:** `tests/integration/load/homepage.test.ts`

The mock of `postResponseToPost` inside this file currently controls which posts are "pinned" by checking the slug. After this change the adapter reads `postResponse.pinned` directly. Update the mock accordingly.

**Update mock: `vi.mock('$lib/adapters/post', ...)`**

Change the `postResponseToPost` mock implementation so it reads `postResponse.pinned` from the object instead of matching slugs:

```typescript
vi.mock('$lib/adapters/post', () => ({
  postResponseToPost: vi.fn((postResponse) => ({
    id: postResponse.id,
    slug: postResponse.slug,
    title: postResponse.title,
    dek: postResponse.description || '',
    date: 'May 18, 2026',
    short: 'May',
    readTime: 5,
    pinned: postResponse.pinned,   // WAS: slug-based lookup
    stats: postResponse.stats
  }))
}));
```

**Update test: `'should separate pinned from recent posts'`**

The mock `PostResponse` objects in this test must include a `pinned` field. Replace slug-based pinning logic with explicit `pinned` values:

```
Test file: tests/integration/load/homepage.test.ts
Test name: 'should separate pinned from recent posts'
```

- Post 1: `{ slug: 'lump-of-matter', pinned: true, ... }`
- Post 2: `{ slug: 'hofstadters-mirror', pinned: true, ... }`
- Post 3: `{ slug: 'other-post', pinned: false, ... }`
- Post 4: `{ slug: 'another-post', pinned: false, ... }`
- Assert `result.pinned` has length 2
- Assert `result.recent` has length 2

**Update test: `'should fetch posts from API'`**

The mock response must include `pinned: true` on the `lump-of-matter` post object.

**Update test: `'should transform posts to frontend format'`**

Mock post must include `pinned: false` to satisfy the updated `PostResponse` type.

**Update test: `'should handle empty response'`**

No change needed (no posts to annotate).

---

## 8. Fixtures and Mocks Required

| Test file | Mocks/fixtures needed |
|---|---|
| `tests/unit/adapters/post.test.ts` | `mockPostResponse` updated to include `pinned: boolean` |
| `tests/integration/api/public.test.ts` | DB inserts include `pinned` value |
| `tests/integration/api/admin.test.ts` | DB inserts include `pinned` value; request bodies include `pinned` |
| `tests/integration/api/v1.test.ts` | Request bodies include `pinned` value |
| `tests/integration/load/homepage.test.ts` | Mock `postResponseToPost` reads `pinned` from response; mock `PostResponse` objects include `pinned` |

No S3 mocks are required for this spec (no S3 operations change).

---

## 9. Validation Criteria

1. `pinned` column present in the `posts` table with `NOT NULL DEFAULT false`
2. `GET /api/posts` response objects include `pinned: boolean`
3. `GET /api/posts/[slug]` response includes `pinned: boolean`
4. `POST /api/admin/posts` with `pinned: true` creates a pinned post
5. `PUT /api/admin/posts/[slug]` with `pinned: false` unsets pinned
6. `PATCH /api/admin/posts/[slug]` with `{ pinned: true }` sets pinned
7. `PATCH /api/admin/posts/[slug]` without `pinned` field leaves pinned unchanged
8. `POST /api/v1/posts` with `pinned: true` stores pinned correctly
9. `postResponseToPost` returns `pinned` from the response object, not from slug lookup
10. `isPinned` function does not exist anywhere in `src/`
11. All tests pass with zero failures
