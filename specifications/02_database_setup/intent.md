# Intent: Database Setup

## What

Establish the complete database layer for eternal-braid using Drizzle ORM and Neon Postgres. This includes defining all six database tables (posts, post_stats, tags, post_tags, users, sessions), configuring the database connection, implementing a type-safe query interface, and providing migration management and seed data for development.

## Why

The database is the source of truth for all blog metadata, engagement metrics, and authentication state. Setting up the schema and ORM layer now enables all future features (blog posts, admin panel, API endpoints, MCP server) to interact with persistent data in a type-safe, maintainable way. Drizzle ORM provides excellent TypeScript integration while keeping the SQL transparent and performant.

## Scope

This specification covers:

- Drizzle ORM configuration and connection to Neon Postgres
- Complete schema definitions for all six tables with proper types, constraints, and indexes
- Migration system using Drizzle Kit for version-controlled schema changes
- Type-safe database client exports for use throughout the application
- Seed script to create an initial admin user with bcrypt-hashed password
- Environment variable configuration for DATABASE_URL
- Comprehensive tests for schema validation, CRUD operations, and foreign key constraints

The schema implements the design from intent.md:
- `posts`: Blog post metadata with slug-based lookups
- `post_stats`: High-frequency engagement data isolated from posts to avoid row locking
- `tags` + `post_tags`: Many-to-many tagging system
- `users`: Single admin user authentication
- `sessions`: Lucia auth session storage

## Out of Scope

- Lucia auth setup and session management (covered in future auth spec)
- S3 integration for Markdown content (covered in future storage spec)
- API endpoints that use these tables (covered in future API specs)
- Admin UI components (covered in future admin spec)
- Connection pooling configuration (Neon handles this automatically)

## Success Criteria

When this specification is complete:

1. Database connection works via `DATABASE_URL` environment variable
2. All migrations can be generated via `npx drizzle-kit generate`
3. All migrations can be applied via `npx drizzle-kit migrate`
4. Seed script creates admin user: `npm run db:seed`
5. Type-safe database client can be imported: `import { db } from '$lib/db'`
6. All table schemas export type definitions for use in application code
7. Tests validate schema constraints (unique indexes, foreign keys, cascading deletes)
8. Tests verify basic CRUD operations work correctly

The database layer is ready for API endpoints to build on top of it.
