# Tasks: Project Bootstrap

## Phase 1: SvelteKit Initialization

- [ ] Run `npm create svelte@latest` with TypeScript and ESLint options
- [ ] Verify dev server starts with `npm run dev`
- [ ] Enable TypeScript strict mode in `tsconfig.json`
- [ ] Verify build completes with `npm run build`

## Phase 2: Testing Infrastructure Setup

### Vitest Configuration (Red Phase)

- [ ] Write test config for unit tests (`vitest.config.unit.ts`)
- [ ] Write test config for integration tests (`vitest.config.integration.ts`)
- [ ] Write smoke test in `tests/unit/example.test.ts` (fails initially)
- [ ] Write smoke test in `tests/integration/example.test.ts` (fails initially)

### Vitest Configuration (Green Phase)

- [ ] Install Vitest and dependencies (`vitest`, `@vitest/ui`, `@testing-library/svelte`, `jsdom`)
- [ ] Create `tests/unit/` and `tests/integration/` directories
- [ ] Add test scripts to `package.json`
- [ ] Verify unit tests pass with `npm run test:unit`
- [ ] Verify integration tests pass with `npm run test:integration`

### Playwright Configuration (Red Phase)

- [ ] Write Playwright config (`playwright.config.ts`)
- [ ] Write smoke test in `tests/e2e/example.spec.ts` (fails initially)

### Playwright Configuration (Green Phase)

- [ ] Install Playwright (`@playwright/test`)
- [ ] Install Playwright browsers (`npx playwright install`)
- [ ] Create `tests/e2e/` directory
- [ ] Add E2E test script to `package.json`
- [ ] Verify E2E tests pass with `npm run test:e2e`

## Phase 3: Code Quality Tools

### ESLint Setup (Red Phase)

- [ ] Write ESLint config (`eslint.config.js`) with TypeScript and Svelte plugins
- [ ] Add lint script to `package.json`

### ESLint Setup (Green Phase)

- [ ] Install ESLint and plugins (`eslint`, `typescript-eslint`, `eslint-plugin-svelte`, `globals`)
- [ ] Verify linting works with `npm run lint`
- [ ] Fix any linting errors in existing code

### Prettier Setup (Red Phase)

- [ ] Write Prettier config (`.prettierrc`)
- [ ] Add format script to `package.json`

### Prettier Setup (Green Phase)

- [ ] Install Prettier and Svelte plugin (`prettier`, `prettier-plugin-svelte`)
- [ ] Verify formatting works with `npm run format`
- [ ] Format all existing code

## Phase 4: Tailwind CSS Integration

### Tailwind Configuration (Red Phase)

- [ ] Write Tailwind config (`tailwind.config.js`)
- [ ] Write PostCSS config (`postcss.config.js`)
- [ ] Create `src/app.css` with Tailwind directives

### Tailwind Configuration (Green Phase)

- [ ] Install Tailwind and dependencies (`tailwindcss`, `autoprefixer`, `postcss`)
- [ ] Update `src/routes/+layout.svelte` to import `app.css`
- [ ] Update `src/routes/+page.svelte` with Tailwind classes
- [ ] Verify Tailwind styles appear in dev server

## Phase 5: Directory Structure

- [ ] Create `src/lib/.gitkeep` (placeholder for future shared code)
- [ ] Create `static/.gitkeep` (for static assets)
- [ ] Create `terraform/` directory
- [ ] Write `terraform/README.md` (placeholder for future infrastructure)
- [ ] Verify directory structure matches contract

## Phase 6: Environment and Git Configuration

### Environment Variables

- [ ] Write `.env.example` with commented placeholders for future env vars
- [ ] Verify `.gitignore` excludes `.env` files

### Git Setup

- [ ] Write `.gitignore` with all required exclusions
- [ ] Initialize git repository (`git init`)
- [ ] Create initial commit with all files

## Phase 7: Documentation

### README (Red Phase)

- [ ] Write tests that verify README exists and contains required sections (meta-test)

### README (Green Phase)

- [ ] Write `README.md` with all required sections:
  - [ ] Project description
  - [ ] Prerequisites
  - [ ] Setup instructions
  - [ ] Development commands
  - [ ] Testing instructions
  - [ ] Code quality commands
  - [ ] Project structure
  - [ ] Architecture links
  - [ ] Current status
- [ ] Verify README is accurate by following setup instructions in a clean clone

## Phase 8: Final Verification

- [ ] Run `npm install` in a clean directory
- [ ] Run `npm run dev` and verify dev server starts
- [ ] Run `npm run build` and verify build succeeds
- [ ] Run `npm run preview` and verify production build works
- [ ] Run `npm run check` and verify no TypeScript errors
- [ ] Run `npm test` and verify all tests pass
- [ ] Run `npm run test:e2e` and verify E2E tests pass
- [ ] Run `npm run lint` and verify no linting errors
- [ ] Run `npm run format` and verify code is formatted (no changes)
- [ ] Verify `.env.example` exists and documents all expected variables
- [ ] Verify all required directories exist
- [ ] Verify git repository has clean initial commit

## Success Criteria

All checkboxes above are complete and:

1. A fresh clone can run `npm install && npm run dev` successfully
2. All test suites pass (`npm test`, `npm run test:e2e`)
3. Type checking passes (`npm run check`)
4. Code quality tools pass (`npm run lint`, `npm run format`)
5. Build completes successfully (`npm run build`)
6. Project structure matches contract specification
7. README accurately describes setup and development workflow

This specification is frozen after all tasks are verified complete.
