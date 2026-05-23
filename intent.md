# Personal Blog — Architectural Blueprint

## Overview

A personal website with a blog, admin panel, REST API, and MCP server for AI
tooling integration. Content is stored as Markdown files in S3, metadata and
engagement data in Postgres. Frontend built with SvelteKit, hosted on Vercel.

---

## Tech Stack

| Layer              | Choice                       | Rationale                                                    |
| ------------------ | ---------------------------- | ------------------------------------------------------------ |
| Frontend framework | SvelteKit                    | File-based routing, SSR + SSG, API routes built-in           |
| Markdown rendering | `marked` or `unified/remark` | Runtime Markdown-to-HTML, no build-time dependency           |
| Styling            | Tailwind CSS                 | Utility-first, easy to keep minimal and sleek                |
| Database           | Neon (serverless Postgres)   | Free tier, managed, serverless-compatible connection pooling |
| ORM                | Drizzle ORM                  | Lightweight, TypeScript-native, excellent Postgres support   |
| Auth               | Lucia Auth                   | Self-hosted, session-based, stores sessions in Postgres      |
| Content storage    | AWS S3                       | Stores `.md` files; near-free at personal scale              |
| Hosting            | Vercel                       | Zero-config SvelteKit support, auto-deploy from git          |
| MCP server         | Custom Node.js script        | Thin wrapper over your REST API                              |
| DNS / TLS          | Vercel or Cloudflare         | Free TLS, easy custom domain setup                           |
| `robots.txt`       | Static file in `static/`     | Blocks major AI crawlers                                     |

---

## Repository Structure

```
/
├── src/
│   ├── lib/
│   │   ├── db/
│   │   │   ├── schema.ts          # Drizzle schema definitions
│   │   │   └── index.ts           # DB client (Neon + Drizzle)
│   │   ├── s3.ts                  # S3 client helpers (upload, get, delete)
│   │   ├── auth.ts                # Lucia auth instance
│   │   └── markdown.ts            # Markdown rendering helper
│   ├── routes/
│   │   ├── +layout.svelte         # Global layout
│   │   ├── +page.svelte           # Homepage
│   │   ├── blog/
│   │   │   ├── +page.svelte       # Post list
│   │   │   └── [slug]/
│   │   │       └── +page.svelte   # Individual post
│   │   ├── admin/
│   │   │   ├── +layout.server.ts  # Auth guard (redirect if no session)
│   │   │   ├── +page.svelte       # Admin dashboard
│   │   │   ├── posts/
│   │   │   │   ├── +page.svelte   # Post list with edit/delete
│   │   │   │   └── new/
│   │   │   │       └── +page.svelte # Upload new post
│   │   │   └── login/
│   │   │       └── +page.svelte   # Login page
│   │   └── api/
│   │       ├── posts/
│   │       │   ├── +server.ts              # GET /api/posts
│   │       │   └── [slug]/
│   │       │       ├── +server.ts          # GET /api/posts/[slug]
│   │       │       ├── view/
│   │       │       │   └── +server.ts      # POST /api/posts/[slug]/view
│   │       │       └── like/
│   │       │           └── +server.ts      # POST /api/posts/[slug]/like
│   │       ├── tags/
│   │       │   ├── +server.ts              # GET /api/tags
│   │       │   └── [tag]/
│   │       │       └── +server.ts          # GET /api/tags/[tag]
│   │       ├── admin/
│   │       │   └── posts/
│   │       │       ├── +server.ts          # POST /api/admin/posts
│   │       │       └── [slug]/
│   │       │           └── +server.ts      # PUT, DELETE, PATCH
│   │       └── v1/                         # API-key-authed, for MCP
│   │           └── posts/
│   │               ├── +server.ts          # GET, POST
│   │               └── [slug]/
│   │                   └── +server.ts      # GET, PUT, DELETE
├── mcp/
│   ├── index.ts                   # MCP server entrypoint
│   └── tools/
│       ├── list-posts.ts
│       ├── get-post.ts
│       ├── upsert-post.ts
│       └── delete-post.ts
├── static/
│   └── robots.txt                 # AI crawler rules
├── drizzle/
│   └── migrations/                # Drizzle migration files
├── drizzle.config.ts
├── .env                           # Local env vars (never committed)
└── vercel.json                    # Vercel config (if needed)
```

---

## Database Schema

```sql
-- Posts: source of truth for content metadata
CREATE TABLE posts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT NOT NULL UNIQUE,
  title       TEXT NOT NULL,
  description TEXT,                    -- SEO meta + post card previews
  s3_key      TEXT NOT NULL,           -- e.g. "posts/my-first-post.md"
  published   BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Engagement: high-frequency writes isolated from posts table
CREATE TABLE post_stats (
  post_id  UUID PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
  views    INTEGER NOT NULL DEFAULT 0,
  likes    INTEGER NOT NULL DEFAULT 0
);

-- Tags
CREATE TABLE tags (
  id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE post_tags (
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  tag_id  UUID REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);

-- Auth: single admin user
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
);

-- Sessions: managed by Lucia
CREATE TABLE sessions (
  id         TEXT PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
```

### Design notes

- `post_stats` is a separate table so high-frequency `UPDATE` on views/likes
  doesn't lock the `posts` row.
- `published = false` acts as a draft flag — useful for uploading posts via
  admin or MCP without going live immediately.
- Tags are cheap to add now and painful to retrofit later.

---

## Content Flow

```
Write post locally as .md file
          │
          ▼
Admin panel upload form
  ├── Uploads .md to S3 at key: posts/{slug}.md
  └── Inserts row in posts table: { slug, title, description, s3_key, published }
          │
          ▼
Public request: GET /blog/my-post
  ├── SvelteKit load function fetches post row from DB by slug
  ├── Fetches .md content from S3 using s3_key
  ├── Renders Markdown → HTML server-side (marked / remark)
  └── Increments view count via POST /api/posts/[slug]/view
```

---

## API Reference

### Public (no auth)

| Method | Endpoint                 | Description                                                  |
| ------ | ------------------------ | ------------------------------------------------------------ |
| `GET`  | `/api/posts`             | List published posts (slug, title, description, tags, stats) |
| `GET`  | `/api/posts/[slug]`      | Full post + rendered Markdown from S3                        |
| `POST` | `/api/posts/[slug]/view` | Increment view count                                         |
| `POST` | `/api/posts/[slug]/like` | Increment like count                                         |
| `GET`  | `/api/tags`              | List all tags                                                |
| `GET`  | `/api/tags/[tag]`        | Published posts for a given tag                              |

### Admin (session cookie auth)

| Method   | Endpoint                  | Description                                                |
| -------- | ------------------------- | ---------------------------------------------------------- |
| `POST`   | `/api/admin/posts`        | Upload `.md` to S3, insert DB row                          |
| `PUT`    | `/api/admin/posts/[slug]` | Replace `.md` in S3, update DB row                         |
| `PATCH`  | `/api/admin/posts/[slug]` | Update metadata only (title, description, published, tags) |
| `DELETE` | `/api/admin/posts/[slug]` | Delete from S3 and DB                                      |

### MCP / API key auth

| Method   | Endpoint               | Description                      |
| -------- | ---------------------- | -------------------------------- |
| `GET`    | `/api/v1/posts`        | List all posts including drafts  |
| `GET`    | `/api/v1/posts/[slug]` | Full post including unpublished  |
| `POST`   | `/api/v1/posts`        | Upsert post (content + metadata) |
| `DELETE` | `/api/v1/posts/[slug]` | Delete post                      |

API key is passed as `Authorization: Bearer <key>` header. A single static key
stored in env vars is sufficient for personal use.

---

## Authentication

Lucia Auth handles session management with server-side sessions stored in
Postgres.

**Login flow:**

1. `POST /admin/login` with username + password
2. Validate password hash with `bcrypt`
3. Create session via Lucia, set `Set-Cookie` header
4. Redirect to `/admin`

**Route protection:**

- `src/routes/admin/+layout.server.ts` checks for a valid session on every admin
  route
- Redirects to `/admin/login` if no valid session exists
- All `/api/admin/*` endpoints validate session from cookie

**First-time setup:** Seed the `users` table manually with a hashed password via
a one-time script or Drizzle seed file. No registration flow needed.

---

## MCP Server

A standalone Node.js process that wraps your `/api/v1/*` endpoints. Lives in
`/mcp` in the same repo but runs independently.

```typescript
// mcp/index.ts — sketch
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new Server({ name: "blog-mcp", version: "1.0.0" });

server.setRequestHandler("tools/list", async () => ({
  tools: [
    { name: "list_posts", description: "List all blog posts including drafts" },
    { name: "get_post", description: "Get a post by slug including content" },
    { name: "upsert_post", description: "Create or update a post" },
    { name: "delete_post", description: "Delete a post by slug" },
  ],
}));

server.setRequestHandler("tools/call", async (req) => {
  const apiBase = process.env.BLOG_API_URL;
  const apiKey = process.env.BLOG_API_KEY;
  // dispatch to /api/v1/* based on req.params.name
});

const transport = new StdioServerTransport();
await server.connect(transport);
```

**MCP tools:**

| Tool          | Args                                                     | Action                        |
| ------------- | -------------------------------------------------------- | ----------------------------- |
| `list_posts`  | `{ includeDrafts?: boolean, tag?: string }`              | `GET /api/v1/posts`           |
| `get_post`    | `{ slug: string }`                                       | `GET /api/v1/posts/[slug]`    |
| `upsert_post` | `{ slug, title, description, content, published, tags }` | `POST /api/v1/posts`          |
| `delete_post` | `{ slug: string }`                                       | `DELETE /api/v1/posts/[slug]` |

Configure in Claude Desktop (`claude_desktop_config.json`) or any MCP-compatible
client:

```json
{
  "mcpServers": {
    "blog": {
      "command": "node",
      "args": ["/path/to/blog/mcp/index.js"],
      "env": {
        "BLOG_API_URL": "https://yourdomain.com",
        "BLOG_API_KEY": "your-api-key"
      }
    }
  }
}
```

---

## Environment Variables

```bash
# Database
DATABASE_URL=postgresql://...          # Neon connection string

# AWS S3
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
S3_BUCKET_NAME=your-blog-bucket

# Auth
AUTH_SECRET=...                        # Random 32-byte secret for Lucia

# MCP / API
API_KEY=...                            # Static key for /api/v1/* endpoints
```

---

## `robots.txt`

Place in `static/robots.txt`:

```
User-agent: GPTBot
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: Google-Extended
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: *
Allow: /
```

---

## Infrastructure

Minimal — almost everything is managed. Infrastructure as Code managed via **Terraform**.

| Resource     | Provider             | Notes                                                    |
| ------------ | -------------------- | -------------------------------------------------------- |
| App hosting  | Vercel               | Free tier, auto-deploy on push to `main`                 |
| Database     | Neon                 | Free tier, serverless Postgres                           |
| File storage | AWS S3               | Standard storage class; near-zero cost at personal scale |
| DNS          | Vercel or Cloudflare | Free, point your domain here                             |
| TLS          | Vercel (automatic)   | No configuration needed                                  |

**Infrastructure Management:**

All cloud resources (S3, IAM, Neon DB) are provisioned and managed via Terraform:
- Terraform configuration lives in `terraform/`
- State stored remotely (S3 backend or Terraform Cloud)
- Changes applied via `terraform plan` → `terraform apply` workflow
- Enables reproducible infrastructure, version control, and easy teardown/recreation

**S3 bucket configuration (via Terraform):**

- Private bucket — no public access
- SvelteKit backend fetches content and serves it; never expose S3 URLs directly
- Enable versioning if you want a history of edits (optional but cheap)
- IAM user with minimal policy: `s3:GetObject`, `s3:PutObject`,
  `s3:DeleteObject` on your bucket only

---

## Build & Deploy

```bash
# Infrastructure provisioning (one-time setup)
cd terraform
terraform init
terraform plan
terraform apply

# Local development
npm install
npm run dev               # SvelteKit dev server

# DB migrations
npx drizzle-kit generate  # Generate migration from schema changes
npx drizzle-kit migrate   # Apply migrations to Neon

# MCP server (separate terminal)
cd mcp && node index.js

# Deploy
git push origin main      # Vercel picks this up automatically
```

---

## Future Considerations

These are out of scope for v1 but worth keeping in mind as you design:

- **HTML-rich posts:** If you later want richer content beyond Markdown, store
  `.html` files in S3 instead. Add `DOMPurify` or `sanitize-html` in the render
  pipeline to prevent XSS. The DB schema and API contract stay the same.
- **View count debouncing:** At scale, batch view increments (e.g. write to a
  queue, flush periodically) to avoid thundering-herd on `post_stats`. Not a
  concern at personal scale.
- **Like deduplication:** Currently likes are unlimited per visitor. A simple
  `localStorage` flag on the frontend prevents repeat likes without needing a
  backend change.
- **2FA:** Add TOTP via `otplib` to the login flow if you want hardened admin
  access.
- **S3 versioning:** Enable on your bucket to get free revision history for post
  edits.
- **RSS feed:** A `GET /rss.xml` endpoint that queries published posts and
  returns an RSS feed is a nice add and takes ~30 lines.
