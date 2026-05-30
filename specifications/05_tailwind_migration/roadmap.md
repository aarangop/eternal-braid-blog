# Roadmap: Tailwind CSS Migration

## Step 1 — Per-palette theme files

Create `src/lib/styles/themes/moss.css`, `paper.css`, and `aged.css`. Each file contains a `:root` block (light variables) and a `[data-theme="dark"]` block (dark variables) using the exact CSS custom property values already defined in `design-tokens.css`. Move the Google Fonts `@import` into these files (or into `app.css`; see Step 2).

**Done when:**
- Three files exist at the specified paths.
- Each file compiles without errors.
- Every CSS variable from the original `design-tokens.css` is present in the corresponding theme file.

---

## Step 2 — Update `app.css`

Replace the import of `design-tokens.css` with a single `@import` of the active palette file (default: `moss.css`). Move the `.eb` base typography rules and the `@layer components` semantic classes (`.lnk`, `.mono`, `.eyebrow`, `.icon-btn`, `.thumb`, `.dropcap`) into `app.css` so they are available globally under `@tailwind base` / `@tailwind components`.

**Done when:**
- `app.css` imports one theme file.
- `design-tokens.css` is no longer imported anywhere.
- All `@layer components` class definitions are present.
- The app compiles and renders correctly in the browser with the moss palette.

---

## Step 3 — Extend `tailwind.config.js`

Add `theme.extend` entries for:
- Semantic color aliases (`eb-bg`, `eb-bg-sunk`, `eb-ink`, `eb-ink-soft`, `eb-ink-faint`, `eb-rule`, `eb-primary`, `eb-accent`, `eb-mark`, `eb-thumb-on`) pointing to `var(--eb-*)`.
- Font family overrides (`font-serif` → EB Garamond, `font-mono` → IBM Plex Mono).
- Selected spacing values for the layout tokens that appear repeatedly across components.

**Done when:**
- `npx tailwindcss --content 'src/**/*.svelte' --dry-run` (or `npm run build`) completes without errors.
- Classes like `text-eb-primary`, `bg-eb-bg`, `font-serif` are recognized by Tailwind.

---

## Step 4 — Migrate components: remove all inline `style:` bindings

For each Svelte file listed in the contract, replace every `style:*` binding with the equivalent Tailwind utility class or `@layer components` class. Files in scope:
1. `src/routes/+page.svelte`
2. `src/routes/blog/[slug]/+page.svelte`
3. `src/lib/components/layout/Sidebar.svelte`
4. `src/lib/components/layout/PostHeader.svelte`
5. `src/lib/components/layout/PostFooter.svelte`
6. `src/lib/components/post/PostCard.svelte`
7. `src/lib/components/post/PostListItem.svelte`
8. `src/lib/components/post/PostContent.svelte`
9. `src/lib/components/ui/Wordmark.svelte`
10. `src/lib/components/svg/BraidMark.svelte` (SVG display attributes only)

**Done when:**
- Zero `style:` bindings remain in the files above (except for SVG presentation attributes on `BraidMark` if the executor judges them non-replaceable).
- `npx svelte-check` reports no type errors.

---

## Step 5 — Verify visual parity and theme toggle

Manual verification and automated Playwright snapshot tests confirm:
- Landing page and post page render identically to their pre-migration appearance in both light and dark modes.
- Theme toggle (light ↔ dark) continues to work.
- Palette store still writes `data-palette` to the root element (forward-compat).

**Done when:**
- Playwright visual snapshot tests pass (or, if no baseline exists, are established in this step).
- `npm run check` passes with zero errors.
- `npm run build` succeeds.
