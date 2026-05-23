# eternal-braid

A personal blog and portfolio website built with SvelteKit following Specification-Driven Development (SDD).

## Features

- 📝 Markdown blog posts stored in AWS S3
- 🗄️ Metadata and engagement tracking in Postgres (Neon)
- 🔐 Admin panel with Lucia Auth
- 🔌 REST API with multiple auth methods
- 🤖 MCP server for AI-assisted content management
- 🎨 Styled with Tailwind CSS
- ☁️ Infrastructure managed with Terraform

## Prerequisites

- Node.js 20+
- npm or pnpm

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:5173
```

## Development Commands

```bash
# Type checking
npm run check
npm run check:watch

# Testing
npm test                  # Run all tests
npm run test:unit         # Unit tests only
npm run test:integration  # Integration tests only
npm run test:e2e          # E2E tests with Playwright

# Code quality
npm run lint              # Run ESLint
npm run format            # Format with Prettier

# Build
npm run build             # Production build
npm run preview           # Preview production build
```

## Project Structure

```
eternal-braid/
├── src/
│   ├── lib/              # Shared utilities and helpers
│   ├── routes/           # SvelteKit routes (pages and API)
│   └── app.css           # Global styles (Tailwind)
├── tests/
│   ├── unit/             # Isolated function tests (Vitest)
│   ├── integration/      # API and DB tests (Vitest)
│   └── e2e/              # End-to-end tests (Playwright)
├── terraform/            # Infrastructure as Code
├── specifications/       # SDD specification documents
└── static/               # Static assets
```

## Specification-Driven Development

This project follows a strict SDD workflow with specialized agents:

1. **Architect** - Writes specifications (intent, roadmap, contract, tasks)
2. **Test Writer** - Writes failing tests based on contracts (red phase)
3. **Executor** - Implements code to make tests pass (green phase)
4. **Auditor** - Validates implementation against specification

See [CLAUDE.md](CLAUDE.md) for detailed development guidelines.

## Architecture

See [intent.md](intent.md) for the complete architectural blueprint.

Key design decisions:
- Content stored as Markdown in S3, not in database
- High-frequency engagement data (views/likes) in separate table to avoid row locking
- Three auth levels: public, session-based admin, API key for MCP
- Serverless-friendly stack (Neon, S3, Vercel)

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Database
DATABASE_URL=postgresql://...

# AWS S3
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
S3_BUCKET_NAME=...

# Auth
AUTH_SECRET=...

# API
API_KEY=...
```

## Infrastructure

Infrastructure is managed via Terraform in the `terraform/` directory.

```bash
cd terraform
terraform init
terraform plan
terraform apply
```

## Deployment

- **Hosting**: Vercel (auto-deploy from `main` branch)
- **Database**: Neon (serverless Postgres)
- **Storage**: AWS S3
- **DNS/TLS**: Vercel (automatic)

## License

Private project - All rights reserved
