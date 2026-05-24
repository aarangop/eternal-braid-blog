# Intent: API Layer

## What

Build the complete REST API layer for eternal-braid, exposing three distinct endpoint groups: public (unauthenticated access to published content), admin (session-based authentication for content management), and MCP/API-key authenticated endpoints for programmatic access. This layer sits between the SvelteKit frontend and the database, providing type-safe request/response handling with proper validation and error responses.

## Why

The API layer is the contract between the client and server. It enforces data validation, authentication rules, and provides a consistent JSON interface for all blog operations. By implementing this now, we enable both the admin UI and the MCP server to interact with blog content through well-defined endpoints. The separation into three authentication levels (public, session, API key) allows flexibility for different use cases while maintaining security.

## Scope

This specification covers:

**Public API** (no authentication required):
- `GET /api/posts` - List published posts with metadata, tags, and stats
- `GET /api/posts/[slug]` - Get single published post (metadata only for now, S3 content in future spec)
- `POST /api/posts/[slug]/view` - Increment view count for a post
- `POST /api/posts/[slug]/like` - Increment like count for a post
- `GET /api/tags` - List all tags with post counts
- `GET /api/tags/[tag]` - Get published posts for a specific tag

**Admin API** (session cookie authentication):
- `POST /api/admin/posts` - Create new post (metadata only, S3 upload in future spec)
- `PUT /api/admin/posts/[slug]` - Full update of post metadata
- `PATCH /api/admin/posts/[slug]` - Partial update (e.g., toggle published status)
- `DELETE /api/admin/posts/[slug]` - Delete post and associated data

**MCP/API Key API** (Bearer token authentication):
- `GET /api/v1/posts` - List all posts including drafts
- `GET /api/v1/posts/[slug]` - Get single post including unpublished
- `POST /api/v1/posts` - Create or update post (upsert by slug)
- `DELETE /api/v1/posts/[slug]` - Delete post

**Additional Features:**
- Request validation using Zod schemas for all POST/PUT/PATCH endpoints
- Consistent error response format: `{ error: string, details?: any }`
- Proper HTTP status codes (200, 201, 400, 401, 403, 404, 500)
- Query parameter support for filtering (published, tag, limit, offset)
- Service layer separation for business logic
- Authentication middleware stubs (fully implemented auth in future spec)
- Type exports for request/response schemas

## Out of Scope

- S3 content upload/download (covered in future storage spec) - For now, `s3_key` is generated but not used
- Full Lucia auth implementation (covered in future auth spec) - Auth middleware will be stubbed
- Rate limiting (future enhancement)
- CORS configuration (will be added when needed for frontend deployment)
- Full content rendering in responses (posts return metadata only)
- WebSocket support for real-time updates
- Pagination metadata (total count, page numbers)
- Search functionality

## Success Criteria

When this specification is complete:

1. All 13 API endpoints exist and return properly typed JSON responses
2. Public endpoints return only published posts; admin/MCP endpoints can access drafts
3. Request validation rejects invalid payloads with 400 status and clear error messages
4. Database operations (CRUD) work correctly through API endpoints
5. View and like increments work atomically
6. Tag filtering returns correct posts
7. Authentication checks return 401 for missing credentials, 403 for invalid credentials
8. All endpoints have corresponding integration tests with >90% coverage
9. Service layer abstracts business logic from route handlers
10. Type-safe schemas can be imported and used in frontend code

The API layer is ready for the admin UI and MCP server to consume.
