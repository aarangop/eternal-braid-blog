# API Quick Reference

## Public Endpoints (No Authentication)

### List Posts
```bash
GET /api/posts?published=true&tag=typescript&limit=20&offset=0
```

Response:
```json
{
  "posts": [...],
  "count": 10
}
```

### Get Single Post
```bash
GET /api/posts/hello-world
```

Response:
```json
{
  "id": "uuid",
  "slug": "hello-world",
  "title": "Hello World",
  "description": "My first post",
  "s3Key": "posts/hello-world.md",
  "published": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z",
  "stats": {
    "views": 42,
    "likes": 7
  },
  "tags": [
    { "id": "uuid", "name": "typescript" }
  ]
}
```

### Increment Views
```bash
POST /api/posts/hello-world/view
```

Response:
```json
{
  "views": 43,
  "likes": 7
}
```

### Increment Likes
```bash
POST /api/posts/hello-world/like
```

Response:
```json
{
  "views": 43,
  "likes": 8
}
```

### List Tags
```bash
GET /api/tags
```

Response:
```json
{
  "tags": [
    { "id": "uuid", "name": "typescript", "postCount": 5 }
  ],
  "count": 1
}
```

### Get Posts by Tag
```bash
GET /api/tags/typescript
```

Response:
```json
{
  "posts": [...],
  "count": 5
}
```

---

## Admin Endpoints (Session Cookie Required)

### Create Post
```bash
POST /api/admin/posts
Cookie: session=<your-session-cookie>
Content-Type: application/json

{
  "slug": "my-post",
  "title": "My Post",
  "description": "A great post",
  "published": false,
  "tags": ["typescript", "web"]
}
```

Response: `201 Created` with post object

### Update Post (Full)
```bash
PUT /api/admin/posts/my-post
Cookie: session=<your-session-cookie>
Content-Type: application/json

{
  "title": "Updated Title",
  "description": "Updated description",
  "published": true,
  "tags": ["typescript"]
}
```

Response: `200 OK` with updated post object

### Update Post (Partial)
```bash
PATCH /api/admin/posts/my-post
Cookie: session=<your-session-cookie>
Content-Type: application/json

{
  "published": true
}
```

Response: `200 OK` with updated post object

### Delete Post
```bash
DELETE /api/admin/posts/my-post
Cookie: session=<your-session-cookie>
```

Response:
```json
{
  "success": true,
  "message": "Post deleted successfully"
}
```

---

## MCP Endpoints (API Key Required)

### List All Posts (Including Drafts)
```bash
GET /api/v1/posts?published=false
Authorization: Bearer <your-api-key>
```

Response:
```json
{
  "posts": [...],
  "count": 15
}
```

### Upsert Post
```bash
POST /api/v1/posts
Authorization: Bearer <your-api-key>
Content-Type: application/json

{
  "slug": "my-post",
  "title": "My Post",
  "description": "A great post",
  "published": false,
  "tags": ["typescript"]
}
```

Response: `201 Created` with post object

### Get Post (Including Unpublished)
```bash
GET /api/v1/posts/my-draft
Authorization: Bearer <your-api-key>
```

Response: Post object (even if unpublished)

### Delete Post
```bash
DELETE /api/v1/posts/my-post
Authorization: Bearer <your-api-key>
```

Response:
```json
{
  "success": true,
  "message": "Post deleted successfully"
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Invalid request body",
  "details": { ... }
}
```

### 401 Unauthorized
```json
{
  "error": "Authentication required"
}
```

or

```json
{
  "error": "API key required"
}
```

### 403 Forbidden
```json
{
  "error": "Invalid API key"
}
```

### 404 Not Found
```json
{
  "error": "Post not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "Failed to create post",
  "details": "Error message"
}
```

---

## Environment Variables

Required in `.env`:
```bash
# Database
DATABASE_URL=postgresql://...

# API Key for MCP endpoints
API_KEY=your-secure-api-key-here
```

---

## Validation Rules

### Slug Format
- Lowercase letters, numbers, and hyphens only
- Pattern: `/^[a-z0-9-]+$/`
- Min length: 1, Max length: 200
- Example: `hello-world`, `my-post-123`

### Title
- Min length: 1, Max length: 200

### Description
- Optional
- Max length: 500

### Tags
- Array of strings
- Each tag: Min 1, Max 50 characters

### Query Parameters
- `limit`: 1-100, default 20
- `offset`: 0+, default 0
- `published`: 'true' or 'false'
- `tag`: any string

---

## S3 Key Generation

All posts get an S3 key following the pattern:
```
posts/{slug}.md
```

Example:
- Slug: `hello-world` → S3 Key: `posts/hello-world.md`
- Slug: `my-post-123` → S3 Key: `posts/my-post-123.md`

---

## Notes

- **Session Auth**: Currently stubbed - accepts any session cookie value
- **Stats**: Increments are atomic using SQL
- **Tags**: Created automatically if they don't exist
- **Timestamps**: Always returned as ISO 8601 strings
- **Unpublished Posts**: Only accessible via admin/MCP endpoints, not public
