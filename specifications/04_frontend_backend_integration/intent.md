# Intent: Frontend-Backend Integration

## What

Connect the existing frontend components to the REST API backend. Currently, the frontend displays mock data from `src/lib/data/posts.ts`, while the backend provides a complete API with different response schemas. This spec integrates the two by:

- Creating SvelteKit load functions to fetch data from API endpoints
- Adapting backend `PostResponse` schema to frontend `Post` interface
- Updating components to handle loading states and errors
- Fetching markdown content from the backend (which retrieves from S3)
- Adding view and like tracking via API calls

## Why

The frontend and backend were developed independently. The frontend uses a simple `Post` interface optimized for display (`dek`, `date`, `readTime`, `pinned`, `body`), while the backend returns `PostResponse` with database fields (`description`, `createdAt`, `s3Key`, `stats`, `tags`). This integration layer:

1. **Maintains clean separation**: Frontend components keep their display-focused interface
2. **Adapts at the boundary**: Load functions transform API data to component expectations
3. **Enables real functionality**: Replaces static mock data with live content from Postgres and S3
4. **Preserves type safety**: TypeScript ensures transformations are correct

## Scope

**In scope:**
- SvelteKit `+page.server.ts` load functions for all blog pages
- Adapter functions to transform `PostResponse` → `Post`
- Error handling and loading states in page components
- Markdown content fetching via backend endpoint
- View count increment on post view
- Like button integration with API

**Out of scope:**
- Admin panel UI (future spec)
- S3 upload functionality (handled by existing backend)
- Authentication UI (session management in future spec)
- Read time calculation algorithm (compute from markdown length)
- "Pinned" posts logic (hardcode initially, database field in future)

## Success Criteria

- Homepage displays real posts from database
- Individual post pages render markdown from S3
- View counts increment when posts are viewed
- Like button calls API and updates state
- Type safety maintained across API boundary
- Loading states show before data arrives
- Errors handled gracefully with user feedback
- No mock data remains in production code path
