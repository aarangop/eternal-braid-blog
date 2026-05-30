# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**eternal-braid** is a personal blog and portfolio website built with SvelteKit. It features:
- Markdown blog posts stored in AWS S3
- Metadata and engagement tracking in Postgres (Neon)
- Admin panel with Lucia Auth session management
- REST API with both session-based and API-key authentication
- MCP (Model Context Protocol) server for AI-assisted content management

See [intent.md](intent.md) for the complete architectural blueprint.

## Tech Stack

- **Framework**: SvelteKit with TypeScript
- **Database**: Neon (serverless Postgres) with Drizzle ORM
- **Content Storage**: AWS S3 for Markdown files
- **Auth**: Lucia Auth (session-based, stored in Postgres)
- **Styling**: Tailwind CSS
- **Markdown**: `marked` or `unified/remark`
- **Hosting**: Vercel
- **Testing**: Vitest (unit/integration), Playwright (E2E), @testing-library/svelte (components)

## Development Commands

```bash
# Infrastructure provisioning (one-time setup)
cd terraform
terraform init            # Initialize Terraform
terraform plan            # Preview infrastructure changes
terraform apply           # Apply infrastructure changes
terraform destroy         # Tear down infrastructure (use with caution)

# Install dependencies
npm install

# Development server
npm run dev

# Type checking
npm run check

# Build for production
npm run build

# Preview production build
npm run preview

# Run tests
npm test                  # All tests
npm run test:unit         # Unit tests only
npm run test:integration  # Integration tests only
npm run test:e2e          # Playwright E2E tests

# Database migrations
npx drizzle-kit generate  # Generate migration from schema changes
npx drizzle-kit migrate   # Apply migrations to Neon
npx drizzle-kit studio    # Open Drizzle Studio (DB GUI)

# Linting and formatting
npm run lint
npm run format
```

## Architecture

### Content Flow

Blog posts follow this lifecycle:
1. Written locally as `.md` files
2. Uploaded via admin panel or MCP server
3. Stored in S3 at `posts/{slug}.md`
4. Metadata inserted into `posts` table
5. Fetched on-demand for rendering (server-side)
6. Rendered from Markdown to HTML using `marked`/`remark`

### Database Schema

Four core tables:
- **`posts`**: Metadata (slug, title, description, s3_key, published status)
- **`post_stats`**: High-frequency engagement data (views, likes) — separate table to avoid row locking
- **`tags`** + **`post_tags`**: Many-to-many relationship for categorization
- **`users`** + **`sessions`**: Lucia auth tables for admin access

### API Structure

Three authentication levels:

1. **Public** (`/api/posts`, `/api/tags`): No auth required
2. **Admin** (`/api/admin/*`): Session cookie auth (Lucia)
3. **MCP/API Key** (`/api/v1/*`): Bearer token auth for programmatic access

### Directory Structure

```
src/
├── lib/
│   ├── db/
│   │   ├── schema.ts    # Drizzle schema definitions
│   │   └── index.ts     # DB client instance
│   ├── s3.ts            # S3 upload/get/delete helpers
│   ├── auth.ts          # Lucia auth instance
│   └── markdown.ts      # Markdown → HTML rendering
├── routes/
│   ├── blog/            # Public blog pages
│   ├── admin/           # Protected admin UI
│   └── api/             # REST API endpoints
mcp/
├── index.ts             # MCP server entrypoint
└── tools/               # MCP tool implementations
terraform/
├── main.tf              # Main Terraform configuration
├── variables.tf         # Input variables
├── outputs.tf           # Output values
├── s3.tf                # S3 bucket configuration
├── iam.tf               # IAM users and policies
└── neon.tf              # Neon DB configuration (if supported)
tests/
├── unit/                # Isolated function tests
├── integration/         # API + DB tests
└── e2e/                 # Playwright tests
```

## Specification-Driven Development (SDD)

**CRITICAL:** This project follows a strict SDD workflow. See [AGENTS.md](AGENTS.md) for complete workflow rules.

### Agent-Based Workflow

All development MUST follow this sequence:

1. **architect** agent → Writes specifications in `specifications/XX_feature_name/`
   - `intent.md` — what and why (plain language, <300 words)
   - `roadmap.md` — ordered sub-steps with completion criteria
   - `contract.md` — technical spec (schemas, endpoints, types, **test specifications**)
   - `tasks.md` — TDD checklist in strict order

2. **test-writer** agent → Writes **failing tests** based on contract.md
   - Tests in `tests/{unit,integration,e2e}/`
   - Must confirm red phase: "X tests written, X failing"
   - **NO production code written yet**

3. **executor** agent → Implements code to make tests **pass**
   - Production code in `src/`
   - Follow tasks.md order strictly
   - Must confirm green phase: "X tests passing, 0 failing"

4. **auditor** agent → Validates implementation against contract
   - Writes `specifications/XX_name/audit.md`
   - Verdict: PASS | PASS WITH NOTES | FAIL
   - **NOT** a generic summary file

### Enforcement Rules

**❌ NEVER:**
- Write production code without tests first (violates TDD red phase)
- Skip the test-writer agent phase
- Create summary files instead of audit.md (e.g., `API_IMPLEMENTATION_SUMMARY.md`)
- Modify frozen specs (create amendment specs instead)
- Write tests after production code

**✅ ALWAYS:**
- Invoke agents in sequence: architect → test-writer → executor → auditor
- Write tests first (red phase), then implementation (green phase)
- Use audit.md for validation, not summary documents
- Reference contract items in test comments
- Follow tasks.md checkbox order
- Use test database for integration tests
- Mock external dependencies (S3, external APIs) in unit tests

### Quick Reference

| Need to... | Use Agent | Output Location |
|-----------|-----------|----------------|
| Plan a feature | architect | `specifications/XX_name/*.md` |
| Write tests | test-writer | `tests/**/*.test.ts` |
| Implement code | executor | `src/**/*` |
| Validate work | auditor | `specifications/XX_name/audit.md` |

**See [AGENTS.md](AGENTS.md) for detailed workflow, rules, and examples.**

## Code Conventions

### TypeScript

- Use strict mode (`"strict": true` in tsconfig.json)
- Explicit return types on all functions
- No `any` types — use `unknown` and type guards instead
- Prefer `interface` over `type` for object shapes

### SvelteKit

- Server-side logic: `+server.ts` (API routes) or `+page.server.ts` (page loads)
- Client components: `+page.svelte`
- Shared types in `src/lib/types/`
- Use SvelteKit's `error()` and `fail()` for proper HTTP responses

### Database

- All DB access through Drizzle ORM
- Migrations tracked in `drizzle/migrations/`
- Use `RETURNING` clauses for insert/update operations
- Prefer transactions for multi-step operations

### S3

- All S3 operations go through `src/lib/s3.ts`
- Never expose S3 URLs directly — serve content through SvelteKit
- S3 keys follow pattern: `posts/{slug}.md`

### Authentication

- Session validation via Lucia helpers in `src/lib/auth.ts`
- Admin routes protected by `+layout.server.ts` session checks
- API key stored in env vars, validated in `/api/v1/*` endpoints

### Testing

- **Unit tests**: Mock external dependencies (DB, S3, external APIs)
- **Integration tests**: Use test database, mock S3 and external APIs
- **E2E tests**: Full stack, seed DB with fixtures before each test
- All tests must reference their contract: `// Contract: specifications/XX_name/contract.md`

## Environment Variables

Required for local development (`.env` file):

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

## Common Patterns

### Adding a New API Endpoint

1. Define contract in a specification (via Architect agent)
2. Write failing tests (via Test Writer agent)
3. Implement in `src/routes/api/*/+server.ts` (via Executor agent)
4. Validate with Auditor agent

### Adding a New Database Table

1. Update `src/lib/db/schema.ts` with Drizzle schema
2. Generate migration: `npx drizzle-kit generate`
3. Apply migration: `npx drizzle-kit migrate`
4. Update types in `src/lib/types/` if needed

### Adding a New MCP Tool

1. Define tool contract in specification
2. Implement in `mcp/tools/`
3. Register in `mcp/index.ts`
4. Update MCP client config with new tool

## Security Considerations

- **Never commit** `.env` files or secrets
- S3 bucket is private — content served only through SvelteKit backend
- Admin routes protected by session middleware
- API key auth for `/api/v1/*` endpoints
- Input validation at API boundaries (use Zod or TypeScript guards)
- `robots.txt` blocks AI crawlers (GPTBot, ClaudeBot, etc.)

## Infrastructure as Code (Terraform)

All cloud infrastructure is managed via Terraform in the `terraform/` directory:

- **S3 bucket**: Private bucket for Markdown storage, versioning enabled
- **IAM user**: Minimal permissions (GetObject, PutObject, DeleteObject on blog bucket only)
- **Neon DB**: Provisioned via Terraform (if Neon provider is used) or documented for manual setup
- **State management**: Remote state stored in S3 backend or Terraform Cloud

**Workflow:**
1. Make changes to `.tf` files in `terraform/`
2. Run `terraform plan` to preview changes
3. Run `terraform apply` to provision/update resources
4. Outputs (bucket name, IAM credentials) exported and used in `.env`

## Deployment

- Vercel auto-deploys from `main` branch
- Environment variables configured in Vercel dashboard (or via Terraform Vercel provider)
- Database migrations run manually before deploy if schema changes
- Infrastructure changes applied via Terraform before code deploy if needed

## Future Considerations

See "Future Considerations" section in [intent.md](intent.md) for planned features:
- HTML-rich posts with sanitization
- View count debouncing for scale
- Like deduplication via localStorage
- 2FA for admin login
- S3 versioning for post revision history
- RSS feed endpoint
