# Tasks: Tailwind CSS Migration

Follow the SDD workflow: write failing tests first (red phase), implement (green phase), verify.

---

## Phase 1 — Theme file structure tests (red)

- [ ] Write tests for theme file structure and app.css import (red phase)
  - File: `tests/unit/styles/theme-files.test.ts`
  - Cases: all 6 per-palette × per-theme variable presence tests
  - Case: app.css imports exactly one theme file and not design-tokens.css
  - These tests read actual source files; they fail until the files are created

- [ ] Write tests for Tailwind config token presence (red phase)
  - File: `tests/unit/styles/tailwind-config.test.ts`
  - Cases: all 10 color tokens present, serif/mono font families present, content glob covers svelte files

- [ ] Write tests for no-inline-styles static analysis (red phase)
  - File: `tests/unit/styles/no-inline-styles.test.ts`
  - Cases: one test per file listed in contract section 4 (8 tests, excluding Wordmark and BraidMark)

- [ ] Write Playwright visual tests (red phase)
  - File: `tests/e2e/visual/landing.spec.ts`
  - Cases: DOM attribute checks on landing (light + dark) and post page; theme toggle attribute change

- [ ] Confirm all new tests fail (red phase confirmed)

---

## Phase 2 — Create per-palette theme files (green)

- [ ] Create `src/lib/styles/themes/moss.css` with `:root` and `[data-theme="dark"]` variable blocks
  - Copy values verbatim from `design-tokens.css` `.eb[data-palette='moss']` blocks
  - Include Google Fonts `@import` at top of this file (remove from design-tokens.css or app.css)

- [ ] Create `src/lib/styles/themes/paper.css` with `:root` and `[data-theme="dark"]` blocks
  - Copy values from `.eb[data-palette='paper']` blocks

- [ ] Create `src/lib/styles/themes/aged.css` with `:root` and `[data-theme="dark"]` blocks
  - Copy values from `.eb[data-palette='aged']` blocks

- [ ] Verify theme file tests pass (green for Phase 2)

---

## Phase 3 — Update `app.css` (green)

- [ ] Replace `@import './lib/styles/design-tokens.css'` with `@import './lib/styles/themes/moss.css'`

- [ ] Move `.eb` base typography rules into `@layer base` in `app.css`
  - Include: background, color, font-family, font-size, line-height, font-feature-settings, -webkit-font-smoothing, text-rendering, transition, scrollbar-width
  - Include: `.eb *` box-sizing reset
  - Include: `.eb a` text-decoration reset
  - Include: `::selection` rule
  - Include: `@media (max-width: 768px)` font-size adjustment

- [ ] Add `@layer components` block to `app.css` with all semantic classes
  - `.mono` — IBM Plex Mono, tnum
  - `.eyebrow` — mono, uppercase, letter-spacing
  - `.lnk` + `.lnk:hover` — animated underline
  - `.dropcap::first-letter` — drop cap styling
  - `.icon-btn` + `.icon-btn:hover` + mobile media query
  - `.thumb` + `.thumb:hover` + `.thumb:active` + `.thumb[data-on='true']` + mobile media query

- [ ] Verify `design-tokens.css` is no longer imported; verify app still renders correctly

- [ ] Verify app.css import tests pass (green for Phase 3)

---

## Phase 4 — Extend `tailwind.config.js` (green)

- [ ] Add `theme.extend.colors` with all 10 `eb-*` tokens pointing to `var(--eb-*)` values
  - Keys: `eb-bg`, `eb-bg-sunk`, `eb-ink`, `eb-ink-soft`, `eb-ink-faint`, `eb-rule`, `eb-primary`, `eb-accent`, `eb-mark`, `eb-thumb-on`

- [ ] Add `theme.extend.fontFamily.serif` → `["'EB Garamond'", "'Iowan Old Style'", 'Georgia', 'serif']`

- [ ] Add `theme.extend.fontFamily.mono` → `["'IBM Plex Mono'", 'ui-monospace', 'monospace']`

- [ ] Verify there are no key collisions with Tailwind's default scale for the chosen spacing entries; add spacing extensions if the executor judges them useful (optional, see contract note)

- [ ] Run `npm run build` to confirm Tailwind config is valid

- [ ] Verify Tailwind config tests pass (green for Phase 4)

---

## Phase 5 — Migrate components (green)

Work through the 10 files in the order listed. After each file: run `npm run check` to confirm no type errors.

- [ ] Migrate `src/lib/components/svg/BraidMark.svelte`
  - Replace `style:display="block"` and `style:overflow="visible"` with HTML attributes

- [ ] Migrate `src/lib/components/post/PostCard.svelte`
  - Replace all `style:` bindings per contract section 4.6
  - Handle conditional `border-top` with `class:` directive

- [ ] Migrate `src/lib/components/post/PostListItem.svelte`
  - Replace all `style:` bindings per contract section 4.7

- [ ] Migrate `src/lib/components/post/PostContent.svelte`
  - Replace all `style:` bindings per contract section 4.8

- [ ] Migrate `src/lib/components/layout/Sidebar.svelte`
  - Replace all `style:` bindings per contract section 4.3

- [ ] Migrate `src/lib/components/layout/PostHeader.svelte`
  - Replace all `style:` bindings per contract section 4.4
  - Handle `font="inherit"` (use arbitrary value or single inline style)

- [ ] Migrate `src/lib/components/layout/PostFooter.svelte`
  - Replace all `style:` bindings per contract section 4.5

- [ ] Migrate `src/lib/components/ui/Wordmark.svelte`
  - Extract static values (letter-spacing, font-family) to Tailwind classes
  - Keep prop-driven values (size, gap, italic, weight) as inline styles

- [ ] Migrate `src/routes/+page.svelte`
  - Replace all `style:` bindings per contract section 4.1
  - Decide: keep `.landing-grid` as scoped `<style>` block or move to `@layer components`

- [ ] Migrate `src/routes/blog/[slug]/+page.svelte`
  - Replace all `style:` bindings per contract section 4.2

- [ ] Run `npm run check` — expect zero errors

- [ ] Verify no-inline-styles tests pass (green for Phase 5)

---

## Phase 6 — Visual verification (green)

- [ ] Start dev server and manually verify landing page in light mode
  - Confirm intro paragraph, PostCard list, PostListItem list render correctly

- [ ] Manually verify dark mode toggle
  - Click theme toggle; confirm background and text colors change

- [ ] Manually verify post page
  - Navigate to a post; confirm h1, dek, body, thumb button render correctly

- [ ] Run Playwright visual tests
  - `npm run test:e2e -- tests/e2e/visual/`
  - Expected: all DOM attribute assertions pass

- [ ] Run full test suite
  - `npm test`
  - Expected: all tests pass

---

## Phase 7 — Final checks

- [ ] Confirm `design-tokens.css` is imported nowhere (grep confirms)
- [ ] Confirm `npm run build` succeeds
- [ ] Confirm `npm run check` reports zero errors
- [ ] Mark spec frozen — do not modify after this point
