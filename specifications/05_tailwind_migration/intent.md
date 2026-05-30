# Intent: Tailwind CSS Migration

## What

Migrate the eternal-braid styling layer from its current approach — bespoke CSS custom properties on `.eb[data-palette][data-theme]` compound selectors, combined with inline `style:` bindings scattered across every Svelte component — to a clean Tailwind CSS implementation that uses the same design tokens.

## Why

The current implementation has three friction points:

1. **Inline `style:` bindings are verbose and inconsistent.** Every component sets font-family, font-size, line-height, color, and spacing values by hand on individual elements. There is no shared contract between components: if a font-size needs to change, every binding must be found and updated.

2. **Tailwind is already in the stack but is unused semantically.** `tailwind.config.js` is stock. No custom theme tokens are registered, so Tailwind utilities cannot reference the design system. The existing `@tailwind` directives in `app.css` provide only reset and preflight.

3. **Palette switching uses a three-way compound selector per variable.** This couples every variable definition to both palette and theme simultaneously, requiring 6 separate CSS blocks. The simpler production model — one active palette selected by a single `@import` — reduces that to 2 blocks (light and dark) per theme file.

## Scope

- Split `design-tokens.css` into three per-palette CSS files at `src/lib/styles/themes/{moss,paper,aged}.css`. Each defines `:root` (light) and `[data-theme="dark"]` (dark) variable blocks. The active palette is selected by a single `@import` line in `app.css`.
- Extend `tailwind.config.js` to register semantic color, font, and spacing tokens that reference the CSS custom properties.
- Remove all inline `style:` bindings from every `.svelte` file. Replace with Tailwind utility classes or `@layer components` classes for the reusable semantic patterns (`.lnk`, `.mono`, `.eyebrow`, `.dropcap`, `.icon-btn`, `.thumb`).
- The `palette` store and the three theme files are preserved so palette switching remains possible in the future.
- The `design/` folder is not touched.

## Open Questions

- `BraidMark.svelte` uses `style:display="block"` and `style:overflow="visible"` — these are SVG-specific needs and may remain as direct HTML attributes rather than Tailwind classes. Decision deferred to executor.
- The `palette` store drives `data-palette` on the root `.eb` wrapper. After migration the store still exists but CSS selectors no longer key off `data-palette`; only `data-theme` matters. The store should be kept for forward compatibility, but the executor should decide whether to keep writing `data-palette` to the DOM.
