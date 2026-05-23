# Contract: Project Bootstrap

## Configuration Files

### `package.json`

Required fields:

```json
{
  "name": "eternal-braid",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite dev",
    "build": "vite build",
    "preview": "vite preview",
    "check": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json",
    "check:watch": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json --watch",
    "test": "npm run test:unit && npm run test:integration",
    "test:unit": "vitest run --config vitest.config.unit.ts",
    "test:integration": "vitest run --config vitest.config.integration.ts",
    "test:e2e": "playwright test",
    "lint": "eslint .",
    "format": "prettier --write ."
  }
}
```

Required dependencies:
- `svelte`: ^5.x
- `@sveltejs/kit`: ^2.x
- `vite`: ^6.x

Required devDependencies:
- `@sveltejs/adapter-auto`: ^3.x
- `@sveltejs/vite-plugin-svelte`: ^5.x
- `@testing-library/svelte`: ^5.x
- `@playwright/test`: ^1.x
- `@types/node`: ^20.x
- `eslint`: ^9.x
- `eslint-plugin-svelte`: ^2.x
- `prettier`: ^3.x
- `prettier-plugin-svelte`: ^3.x
- `svelte-check`: ^4.x
- `tailwindcss`: ^3.x
- `autoprefixer`: ^10.x
- `postcss`: ^8.x
- `typescript`: ^5.x
- `vitest`: ^2.x
- `@vitest/ui`: ^2.x

### `tsconfig.json`

Must include:

```json
{
  "extends": "./.svelte-kit/tsconfig.json",
  "compilerOptions": {
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "allowJs": true,
    "checkJs": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "skipLibCheck": true,
    "sourceMap": true,
    "moduleResolution": "bundler"
  }
}
```

### `vite.config.ts`

```typescript
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit()]
});
```

### `vitest.config.unit.ts`

```typescript
import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
  plugins: [sveltekit()],
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'tests/', '.svelte-kit/', 'build/']
    }
  }
});
```

### `vitest.config.integration.ts`

```typescript
import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
  plugins: [sveltekit()],
  test: {
    include: ['tests/integration/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'tests/', '.svelte-kit/', 'build/']
    }
  }
});
```

### `playwright.config.ts`

```typescript
import type { PlaywrightTestConfig } from '@playwright/test';

const config: PlaywrightTestConfig = {
  testDir: 'tests/e2e',
  testMatch: /(.+\.)?(test|spec)\.[jt]s/,
  webServer: {
    command: 'npm run build && npm run preview',
    port: 4173
  },
  use: {
    baseURL: 'http://localhost:4173'
  }
};

export default config;
```

### `tailwind.config.js`

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  theme: {
    extend: {}
  },
  plugins: []
};
```

### `postcss.config.js`

```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {}
  }
};
```

### `.prettierrc`

```json
{
  "useTabs": false,
  "tabWidth": 2,
  "singleQuote": true,
  "trailingComma": "none",
  "printWidth": 100,
  "plugins": ["prettier-plugin-svelte"],
  "overrides": [
    {
      "files": "*.svelte",
      "options": {
        "parser": "svelte"
      }
    }
  ]
}
```

### `eslint.config.js`

```javascript
import js from '@eslint/js';
import ts from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

export default [
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs['flat/recommended'],
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node
      }
    }
  },
  {
    files: ['**/*.svelte'],
    languageOptions: {
      parserOptions: {
        parser: ts.parser
      }
    }
  },
  {
    ignores: ['build/', '.svelte-kit/', 'dist/', 'node_modules/']
  }
];
```

### `.gitignore`

```
# Dependencies
node_modules/

# Build outputs
.svelte-kit/
build/
dist/

# Environment variables
.env
.env.local
.env.*.local

# Testing
coverage/
.vitest/

# OS files
.DS_Store
Thumbs.db

# Editor
.vscode/
.idea/
*.swp
*.swo

# Terraform
terraform/.terraform/
terraform/*.tfstate
terraform/*.tfstate.backup
terraform/.terraform.lock.hcl

# Logs
*.log
npm-debug.log*
```

### `.env.example`

```bash
# This file documents required environment variables.
# Copy to .env for local development.

# Database (to be configured in future spec)
# DATABASE_URL=

# AWS S3 (to be configured in future spec)
# AWS_ACCESS_KEY_ID=
# AWS_SECRET_ACCESS_KEY=
# AWS_REGION=
# S3_BUCKET_NAME=

# Auth (to be configured in future spec)
# AUTH_SECRET=

# API (to be configured in future spec)
# API_KEY=
```

## Directory Structure

Required directories with placeholder files:

```
eternal-braid/
├── src/
│   ├── lib/
│   │   └── .gitkeep
│   ├── routes/
│   │   ├── +layout.svelte
│   │   └── +page.svelte
│   └── app.css
├── tests/
│   ├── unit/
│   │   └── example.test.ts
│   ├── integration/
│   │   └── example.test.ts
│   └── e2e/
│       └── example.spec.ts
├── terraform/
│   └── README.md
├── static/
│   └── .gitkeep
└── [config files as above]
```

### `src/app.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### `src/routes/+layout.svelte`

```svelte
<script lang="ts">
  import '../app.css';
</script>

<slot />
```

### `src/routes/+page.svelte`

```svelte
<h1 class="text-3xl font-bold underline">
  Welcome to eternal-braid
</h1>
```

### `terraform/README.md`

```markdown
# Terraform Infrastructure

This directory will contain Terraform configuration for:
- AWS S3 bucket for Markdown storage
- IAM users and policies
- Neon database configuration (if applicable)

Infrastructure provisioning will be covered in a future specification.
```

## Test Specifications

### Unit Test: `tests/unit/example.test.ts`

**Purpose:** Verify Vitest is configured correctly for unit tests.

**Test cases:**

1. **Test function: `test('example unit test passes')`**
   - Input: None (smoke test)
   - Expected output: Test passes
   - Purpose: Verify Vitest unit test runner works

```typescript
import { describe, it, expect } from 'vitest';

describe('Example unit test suite', () => {
  it('example unit test passes', () => {
    expect(true).toBe(true);
  });

  it('can perform basic arithmetic', () => {
    expect(2 + 2).toBe(4);
  });
});
```

### Integration Test: `tests/integration/example.test.ts`

**Purpose:** Verify Vitest is configured correctly for integration tests.

**Test cases:**

1. **Test function: `test('example integration test passes')`**
   - Input: None (smoke test)
   - Expected output: Test passes
   - Purpose: Verify Vitest integration test runner works

```typescript
import { describe, it, expect } from 'vitest';

describe('Example integration test suite', () => {
  it('example integration test passes', () => {
    expect(true).toBe(true);
  });

  it('can import from vitest', () => {
    expect(describe).toBeDefined();
    expect(it).toBeDefined();
    expect(expect).toBeDefined();
  });
});
```

### E2E Test: `tests/e2e/example.spec.ts`

**Purpose:** Verify Playwright is configured correctly for E2E tests.

**Test cases:**

1. **Test function: `test('homepage loads')`**
   - Input: Navigate to base URL
   - Expected output: Page loads, contains "eternal-braid" heading
   - Purpose: Verify Playwright can load the built app

```typescript
import { test, expect } from '@playwright/test';

test('homepage loads', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('eternal-braid');
});

test('has correct page title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/SvelteKit/i);
});
```

## README.md

Required sections:

1. **Project Description:** Brief overview linking to `intent.md`
2. **Prerequisites:** Node.js version requirement (20.x or later)
3. **Setup Instructions:**
   - Clone repository
   - `npm install`
   - Copy `.env.example` to `.env` (not needed yet but document the pattern)
4. **Development Commands:** All npm scripts explained
5. **Project Structure:** Overview of `src/`, `tests/`, `terraform/`
6. **Architecture:** Link to `CLAUDE.md` and `intent.md`
7. **Testing:** How to run tests, what each test type covers
8. **Contributing:** Reference to SDD workflow in `.claude/agents/`

### `README.md` Template

```markdown
# eternal-braid

A personal blog and portfolio website built with SvelteKit, featuring Markdown blog posts, engagement tracking, and AI-assisted content management.

See [intent.md](intent.md) for the complete architectural blueprint.

## Prerequisites

- Node.js 20.x or later
- npm 10.x or later

## Setup

```bash
# Clone the repository
git clone <repository-url>
cd eternal-braid

# Install dependencies
npm install

# Copy environment template (will be needed in future specs)
cp .env.example .env
```

## Development

```bash
# Start dev server
npm run dev

# Type checking
npm run check
npm run check:watch  # Watch mode

# Build for production
npm run build

# Preview production build
npm run preview
```

## Testing

```bash
# Run all tests
npm test

# Run specific test suites
npm run test:unit         # Unit tests (Vitest)
npm run test:integration  # Integration tests (Vitest)
npm run test:e2e          # E2E tests (Playwright)
```

## Code Quality

```bash
# Lint code
npm run lint

# Format code
npm run format
```

## Project Structure

```
src/
├── lib/         # Shared utilities and components
├── routes/      # SvelteKit routes (pages and API endpoints)
└── app.css      # Global styles (Tailwind imports)

tests/
├── unit/        # Isolated function and component tests
├── integration/ # API and database integration tests
└── e2e/         # Full-stack Playwright tests

terraform/       # Infrastructure as Code (future spec)
```

## Architecture

This project follows Specification-Driven Development (SDD). See:

- `CLAUDE.md` — Development guide and tech stack
- `intent.md` — Architectural blueprint
- `.claude/agents/` — SDD agent workflow
- `specifications/` — Feature specifications

## Current Status

**Specification 01: Project Bootstrap** ✓

This is a minimal skeleton. Future specifications will add:
- Database integration (Drizzle ORM + Neon Postgres)
- S3 content storage
- Authentication (Lucia)
- Blog functionality
- Admin panel
- MCP server
```

## Validation Criteria

All tests must pass:
- `npm run check` — No TypeScript errors
- `npm test` — All unit and integration tests pass
- `npm run test:e2e` — All E2E tests pass
- `npm run lint` — No linting errors
- `npm run build` — Build completes successfully

Project must be ready for next specification to add database layer.
