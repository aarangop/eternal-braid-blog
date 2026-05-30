# Intent: Pinned Posts

## What

Move the concept of "pinned" from a hardcoded slug list in the adapter layer into the `posts` database table as a proper boolean column. Every part of the system that currently derives the `pinned` flag from `isPinned(slug)` will instead read it from the database row.

## Why

The homepage already has two sections driven by `post.pinned`. Right now the value is produced by `isPinned()` in `src/lib/adapters/post.ts`, which holds a hardcoded array of three slugs. This is a stopgap that creates two problems:

1. **Fragility** — the list can drift out of sync with the actual posts in the database. Renaming a slug silently removes its pinned status.
2. **No operator control** — there is no way to pin or unpin a post without editing source code and redeploying.

Adding `pinned` to the database makes the flag authoritative, observable, and ready for a future admin UI toggle (which is explicitly out of scope here).

## Scope

This spec covers only the data model and the code that consumes it:

- DB schema: add `pinned boolean NOT NULL DEFAULT false` to the `posts` table
- Drizzle migration: generate and apply
- API schemas (`src/lib/schemas/api.ts`): expose `pinned` in all relevant Zod schemas
- Service layer (`src/lib/services/posts.ts`): verify `pinned` flows through `transformPostToResponse`; add `pinned` to create/update/patch write paths
- Adapter (`src/lib/adapters/post.ts`): remove `isPinned()`, read `postResponse.pinned` directly
- Tests: update and add unit/integration test cases for the above

## Out of Scope

- Admin UI toggle for pinned status
- Homepage rendering logic (already correct — it filters on `p.pinned`)
- The `posts.mock.ts` fixture file (mock data already sets `pinned` manually; no change needed)
- Any new API endpoints

## Open Questions

None. All design decisions are specified by the task brief.
