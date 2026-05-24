# Roadmap: API Layer

## Phase 1: Validation Schemas and Types

**Done when:**
- Zod schemas defined for all request/response payloads
- TypeScript types exported for frontend consumption
- Error response type defined
- All schemas validate required fields and types correctly

**Deliverables:**
- `src/lib/schemas/api.ts` with request/response schemas
- `src/lib/types/api.ts` with inferred TypeScript types

---

## Phase 2: Service Layer

**Done when:**
- Service functions implement all business logic
- Services handle database operations and validation
- Services return consistent result types (success/error)
- Tag operations include create-if-not-exists logic
- Stats increment operations are atomic

**Deliverables:**
- `src/lib/services/posts.ts` with post CRUD operations
- `src/lib/services/stats.ts` with view/like increment logic
- `src/lib/services/tags.ts` with tag CRUD and association logic

---

## Phase 3: Authentication Middleware

**Done when:**
- Session validation middleware exists (stubbed for now)
- API key validation middleware exists
- Middleware returns 401 for missing auth, 403 for invalid auth
- Middleware attaches user context to request locals

**Deliverables:**
- `src/lib/middleware/auth.ts` with validation functions
- Stub implementation that accepts any session/key for testing

---

## Phase 4: Public API Endpoints

**Done when:**
- All 6 public endpoints implemented and tested
- Only published posts returned
- Query parameters work (limit, offset, tag)
- View/like increments work correctly
- Error handling returns proper status codes

**Deliverables:**
- `src/routes/api/posts/+server.ts` (GET list)
- `src/routes/api/posts/[slug]/+server.ts` (GET single)
- `src/routes/api/posts/[slug]/view/+server.ts` (POST increment)
- `src/routes/api/posts/[slug]/like/+server.ts` (POST increment)
- `src/routes/api/tags/+server.ts` (GET list)
- `src/routes/api/tags/[tag]/+server.ts` (GET posts by tag)

---

## Phase 5: Admin API Endpoints

**Done when:**
- All 4 admin endpoints implemented and tested
- Session auth middleware integrated
- Request validation rejects invalid payloads
- Full CRUD operations work
- Partial updates work correctly

**Deliverables:**
- `src/routes/api/admin/posts/+server.ts` (POST create)
- `src/routes/api/admin/posts/[slug]/+server.ts` (PUT, PATCH, DELETE)

---

## Phase 6: MCP/API Key Endpoints

**Done when:**
- All 4 MCP endpoints implemented and tested
- API key auth middleware integrated
- Upsert logic works (create if not exists, update if exists)
- Draft posts accessible with valid API key
- Endpoints return full metadata

**Deliverables:**
- `src/routes/api/v1/posts/+server.ts` (GET list, POST upsert)
- `src/routes/api/v1/posts/[slug]/+server.ts` (GET single, DELETE)

---

## Phase 7: Integration Tests

**Done when:**
- All endpoints have integration tests
- Tests cover success paths, validation errors, auth errors, not found cases
- Tests verify database state changes
- Test coverage >90% for API routes and services
- All tests pass consistently

**Deliverables:**
- `tests/integration/api/public.test.ts`
- `tests/integration/api/admin.test.ts`
- `tests/integration/api/v1.test.ts`
- `tests/integration/services/*.test.ts`

---

## Phase 8: Documentation and Examples

**Done when:**
- API reference documentation complete
- Request/response examples for each endpoint
- Error response examples documented
- Environment variables documented
- Frontend usage examples provided

**Deliverables:**
- Updated README with API usage
- Updated `.env.example` with API_KEY
- JSDoc comments on all public functions
