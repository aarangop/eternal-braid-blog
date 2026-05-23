# Roadmap: Project Bootstrap

## Step 1: Initialize SvelteKit Project

**Done when:**
- `npm create svelte@latest` has been run with TypeScript and ESLint options
- Project compiles successfully with `npm run build`
- Dev server starts with `npm run dev`
- TypeScript strict mode is enabled in `tsconfig.json`

## Step 2: Configure Testing Infrastructure

**Done when:**
- Vitest is installed and configured for unit/integration tests
- Playwright is installed and configured for E2E tests
- `@testing-library/svelte` is installed for component testing
- Test scripts are defined in `package.json` (`test`, `test:unit`, `test:e2e`)
- At least one passing smoke test exists for each test type
- Test coverage reporting is configured

## Step 3: Set Up Code Quality Tools

**Done when:**
- ESLint is configured with TypeScript and Svelte plugins
- Prettier is configured with consistent formatting rules
- `.prettierrc` and `.eslintrc.cjs` exist with project-specific rules
- `npm run lint` and `npm run format` scripts work
- Pre-commit hooks are optional but `.husky/` is not required for this spec

## Step 4: Add Tailwind CSS

**Done when:**
- Tailwind CSS is installed and configured
- `tailwind.config.js` exists with proper paths for Svelte components
- `app.css` imports Tailwind directives
- `+layout.svelte` imports global styles
- A simple styled component demonstrates Tailwind is working

## Step 5: Create Directory Structure

**Done when:**
- `src/lib/` exists for shared utilities and components
- `src/routes/` has default SvelteKit routes
- `tests/unit/`, `tests/integration/`, `tests/e2e/` directories exist
- `terraform/` directory exists with a placeholder README
- `static/` directory exists (SvelteKit default)
- `.env.example` file documents expected environment variables

## Step 6: Configure Git and Documentation

**Done when:**
- `.gitignore` includes `node_modules/`, `.env`, `.svelte-kit/`, `build/`, coverage reports
- Git repository is initialized with an initial commit
- `README.md` exists with:
  - Project description
  - Setup instructions
  - Development commands
  - Link to `CLAUDE.md` and `intent.md`
- `package.json` has correct name, version, and description

## Step 7: Verification

**Done when:**
- `npm install` runs without errors
- `npm run dev` starts the dev server
- `npm run build` completes successfully
- `npm run check` shows no TypeScript errors
- `npm test` runs all test suites and passes
- `npm run lint` passes
- `npm run format` completes without changes (code is already formatted)
