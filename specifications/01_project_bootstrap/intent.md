# Intent: Project Bootstrap

## What

Initialize the eternal-braid blog project as a SvelteKit application with TypeScript, establishing the foundational directory structure, development tooling, and build configuration. This is a minimal skeleton with no external service integrations—no database, no S3, no authentication. Just the scaffolding needed to start building features.

## Why

Before implementing any features, we need a properly configured development environment with type safety, testing infrastructure, and code quality tools. This ensures consistent development practices from day one and provides the foundation for all subsequent specifications.

## Scope

This specification covers:

- SvelteKit project initialization with TypeScript strict mode
- Essential directory structure (`src/lib/`, `src/routes/`, `tests/`, `terraform/`)
- Development dependencies (Vitest for unit testing, Playwright for E2E, Tailwind CSS for styling)
- Code quality tooling (ESLint, Prettier)
- Environment variable structure without service-specific secrets
- Git repository with appropriate `.gitignore`
- Basic README with setup and development instructions

## Out of Scope

- Database setup (Drizzle ORM, Neon connection) — covered in future spec
- S3 configuration and helpers — covered in future spec
- Authentication (Lucia) — covered in future spec
- MCP server setup — covered in future spec
- Deployment configuration (Vercel) — covered in future spec
- Any functional routes or components beyond SvelteKit defaults

## Success Criteria

When this specification is complete, a developer can:

1. Clone the repository
2. Run `npm install`
3. Run `npm run dev` and see the SvelteKit default page
4. Run `npm test` and see passing placeholder tests
5. Run `npm run check` and see no TypeScript errors
6. Run linting and formatting without errors

The project is ready for the next specification to add database integration.
