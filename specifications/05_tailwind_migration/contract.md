# Contract: Tailwind CSS Migration

**References:**
- Spec 04_frontend_backend_integration for existing component interfaces (unchanged)
- `src/lib/styles/design-tokens.css` — canonical token values (source of truth for migration)
- `design/README.md` — original design system reference (read-only)

---

## 1. Per-palette Theme Files

### Required structure

Three files must be created. The user will author the actual oklch values; the
spec defines the required variable names and selector structure. The executor
must not invent values — copy them from `design-tokens.css`.

**File:** `src/lib/styles/themes/moss.css`

```css
/* Google Fonts import lives here (or in app.css — one location only) */
@import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=IBM+Plex+Mono:wght@300;400;500&display=swap');

:root {
  --eb-bg:        /* moss light value */;
  --eb-bg-sunk:   /* moss light value */;
  --eb-ink:       /* moss light value */;
  --eb-ink-soft:  /* moss light value */;
  --eb-ink-faint: /* moss light value */;
  --eb-rule:      /* moss light value */;
  --eb-primary:   /* moss light value */;
  --eb-accent:    /* moss light value */;
  --eb-mark:      /* moss light value */;
  --eb-thumb-on:  /* moss light value */;
}

[data-theme="dark"] {
  --eb-bg:        /* moss dark value */;
  --eb-bg-sunk:   /* moss dark value */;
  --eb-ink:       /* moss dark value */;
  --eb-ink-soft:  /* moss dark value */;
  --eb-ink-faint: /* moss dark value */;
  --eb-rule:      /* moss dark value */;
  --eb-primary:   /* moss dark value */;
  --eb-accent:    /* moss dark value */;
  --eb-mark:      /* moss dark value */;
  --eb-thumb-on:  /* moss dark value */;
}
```

The same structure applies to `paper.css` and `aged.css` with their
respective values from `design-tokens.css`.

### Required CSS custom property names (all 10, all three files)

| Name            | Source variable (from design-tokens.css) |
|-----------------|------------------------------------------|
| `--eb-bg`       | background color                         |
| `--eb-bg-sunk`  | slightly darker background               |
| `--eb-ink`      | primary text color                       |
| `--eb-ink-soft` | secondary text color                     |
| `--eb-ink-faint`| tertiary/muted text color                |
| `--eb-rule`     | hairline border color                    |
| `--eb-primary`  | primary brand color (links, dropcap)     |
| `--eb-accent`   | accent color (post numbers)              |
| `--eb-mark`     | braid ornament color                     |
| `--eb-thumb-on` | filled state of thumbs button            |

---

## 2. Updated `app.css`

```css
/* Active palette — swap this line to switch palettes */
@import './lib/styles/themes/moss.css';

@tailwind base;
@tailwind components;
@tailwind utilities;

/* ── Base: .eb root wrapper ─────────────────────── */
@layer base {
  .eb {
    background: var(--eb-bg);
    color: var(--eb-ink);
    font-family: 'EB Garamond', 'Iowan Old Style', Georgia, serif;
    font-size: 19px;
    line-height: 1.62;
    font-feature-settings: 'kern', 'liga', 'onum';
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
    transition: background 0.3s ease, color 0.3s ease;
    scrollbar-width: none;
  }
  .eb::-webkit-scrollbar { display: none; }
  .eb * { box-sizing: border-box; }
  .eb a { color: inherit; text-decoration: none; }
  ::selection {
    background: var(--eb-accent);
    color: var(--eb-bg);
  }
  @media (max-width: 768px) {
    .eb { font-size: 18px; }
  }
}

/* ── Reusable semantic classes ───────────────────── */
@layer components {
  .mono {
    font-family: 'IBM Plex Mono', ui-monospace, monospace;
    font-feature-settings: 'tnum';
  }

  .eyebrow {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--eb-ink-faint);
  }

  .lnk {
    background-image: linear-gradient(currentColor, currentColor);
    background-position: 0 100%;
    background-repeat: no-repeat;
    background-size: 0% 1px;
    transition: background-size 0.35s ease, color 0.2s ease;
    cursor: pointer;
  }
  .lnk:hover {
    background-size: 100% 1px;
    color: var(--eb-primary);
  }

  .dropcap::first-letter {
    font-family: 'EB Garamond', serif;
    font-weight: 600;
    float: left;
    font-size: 4.2em;
    line-height: 0.86;
    padding: 0.08em 0.08em 0 0;
    color: var(--eb-primary);
    font-feature-settings: 'lnum';
  }

  .icon-btn {
    appearance: none;
    border: 1px solid var(--eb-rule);
    background: transparent;
    color: var(--eb-ink-soft);
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: color 0.2s, border-color 0.2s, background 0.2s;
    font-family: inherit;
  }
  .icon-btn:hover {
    color: var(--eb-primary);
    border-color: var(--eb-primary);
  }
  @media (max-width: 768px) {
    .icon-btn { width: 40px; height: 40px; }
  }

  .thumb {
    appearance: none;
    background: transparent;
    border: 1px solid var(--eb-rule);
    border-radius: 999px;
    color: var(--eb-ink-soft);
    width: 56px;
    height: 56px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition:
      transform 0.18s cubic-bezier(0.2, 0.7, 0.3, 1),
      color 0.2s,
      border-color 0.2s,
      background 0.2s;
    font: inherit;
  }
  .thumb:hover {
    color: var(--eb-primary);
    border-color: var(--eb-primary);
  }
  .thumb:active { transform: scale(0.92); }
  .thumb[data-on='true'] {
    color: var(--eb-bg);
    background: var(--eb-thumb-on);
    border-color: var(--eb-thumb-on);
  }
  @media (max-width: 768px) {
    .thumb { width: 64px; height: 64px; }
  }
}
```

---

## 3. `tailwind.config.js` — Required Shape

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  theme: {
    extend: {
      colors: {
        'eb-bg':        'var(--eb-bg)',
        'eb-bg-sunk':   'var(--eb-bg-sunk)',
        'eb-ink':       'var(--eb-ink)',
        'eb-ink-soft':  'var(--eb-ink-soft)',
        'eb-ink-faint': 'var(--eb-ink-faint)',
        'eb-rule':      'var(--eb-rule)',
        'eb-primary':   'var(--eb-primary)',
        'eb-accent':    'var(--eb-accent)',
        'eb-mark':      'var(--eb-mark)',
        'eb-thumb-on':  'var(--eb-thumb-on)',
      },
      fontFamily: {
        serif: ["'EB Garamond'", "'Iowan Old Style'", 'Georgia', 'serif'],
        mono:  ["'IBM Plex Mono'", 'ui-monospace', 'monospace'],
      },
      spacing: {
        '22':  '22px',
        '44':  '44px',
        '56':  '56px',  // section padding
        '60':  '60px',
        '64':  '64px',
        '72':  '72px',
        '96':  '96px',
      },
    },
  },
  plugins: [],
};
```

The spacing entries supplement Tailwind's default scale (which uses rem-based
values). They allow exact pixel values from the design to be expressed as
`mt-72`, `pb-96`, etc. The executor must verify there are no collisions with
Tailwind's default numeric scale before using pixel-named keys.

> Note: Tailwind's default scale already includes numeric keys (e.g. `72` =
> `18rem`). To avoid ambiguity, the executor should use explicit pixel values
> inside the component's scoped `<style>` block or inline where Tailwind's
> arbitrary value syntax (`mt-[72px]`) is cleaner than overriding the default
> scale. The spacing extension above is the preferred approach; the executor
> chooses the cleanest method.

---

## 4. Component Migration Catalogue

Every `style:` binding that must be removed is listed below, along with the
replacement class or Tailwind utility. Conditional bindings (where the value
depends on runtime state) are flagged.

### 4.1 `src/routes/+page.svelte`

| Element         | Current `style:` binding                              | Replacement                                  |
|-----------------|-------------------------------------------------------|----------------------------------------------|
| Outer scroll div | `width="100%"`, `height="100%"`, `overflow-y="auto"`, `position="relative"` | `class="w-full h-full overflow-y-auto relative"` |
| `<main>`        | `min-width="0"`                                       | `class="min-w-0"`                            |
| Intro `<p>`     | `font-family`, `font-size="30px"`, `line-height="1.36"`, `letter-spacing="-0.2px"`, `margin="0 0 64px"`, `text-wrap="pretty"` | `class="font-serif text-[30px] leading-[1.36] tracking-[-0.2px] mb-[64px] [text-wrap:pretty]"` |
| Eyebrow wrapper div (pinned) | `margin-bottom="22px"`              | `class="mb-[22px]"`                          |
| Pinned list div | `display="flex"`, `flex-direction="column"`           | `class="flex flex-col"`                      |
| Recent section  | `margin-top="72px"`                                   | `class="mt-[72px]"`                          |
| Eyebrow wrapper div (recent) | `margin-bottom="22px"`             | `class="mb-[22px]"`                          |
| Recent list div | `display="flex"`, `flex-direction="column"`, `gap="0"` | `class="flex flex-col gap-0"`               |
| Footer ornament div | `margin-top="96px"`, `display="flex"`, `justify-content="flex-start"`, `color="var(--eb-mark)"`, `opacity="0.55"` | `class="mt-[96px] flex justify-start text-eb-mark opacity-55"` |
| `<style>` block | `.landing-grid` scoped class                          | Keep as scoped `<style>` block (complex grid layout) or move to `@layer components` |

The `.landing-grid` scoped CSS class uses a responsive `grid-template-columns`
value that has no direct Tailwind equivalent. It must remain as a `<style>`
block on the component, or be added to `@layer components` in `app.css` as
`.landing-grid`. Both are acceptable; the executor chooses. The class name
itself does not change.

### 4.2 `src/routes/blog/[slug]/+page.svelte`

| Element              | Current `style:` binding                                            | Replacement                                                          |
|----------------------|---------------------------------------------------------------------|----------------------------------------------------------------------|
| Outer scroll div     | `width="100%"`, `height="100%"`, `overflow-y="auto"`, `position="relative"` | `class="w-full h-full overflow-y-auto relative"`             |
| `<article>`          | `max-width="640px"`, `margin="0 auto"`, `padding="56px 32px 96px"` | `class="max-w-[640px] mx-auto px-[32px] pt-[56px] pb-[96px]"`       |
| `<header>`           | `margin-bottom="44px"`                                              | `class="mb-[44px]"`                                                  |
| `<h1>`               | `font-family`, `font-weight="500"`, `font-size="48px"`, `line-height="1.08"`, `letter-spacing="-0.4px"`, `margin="0 0 16px"`, `text-wrap="pretty"` | `class="font-serif font-medium text-[48px] leading-[1.08] tracking-[-0.4px] mb-4 [text-wrap:pretty]"` |
| Dek `<p>`            | `font-family`, `font-style="italic"`, `font-size="22px"`, `line-height="1.35"`, `color="var(--eb-ink-soft)"`, `margin="0 0 22px"`, `text-wrap="pretty"` | `class="font-serif italic text-[22px] leading-[1.35] text-eb-ink-soft mb-[22px] [text-wrap:pretty]"` |
| Meta div             | (class `mono` already present), `font-size="12px"`, `color="var(--eb-ink-faint)"`, `letter-spacing="0.06px"` | `class="mono text-[12px] text-eb-ink-faint tracking-[0.06px]"`      |
| End-of-essay div     | `margin-top="64px"`, `display="flex"`, `flex-direction="column"`, `align-items="center"`, `gap="28px"` | `class="mt-[64px] flex flex-col items-center gap-[28px]"`           |
| Ornament div         | `color="var(--eb-mark)"`, `opacity="0.7"`                          | `class="text-eb-mark opacity-70"`                                    |

### 4.3 `src/lib/components/layout/Sidebar.svelte`

| Element         | Current `style:` binding                                                | Replacement                                                        |
|-----------------|-------------------------------------------------------------------------|--------------------------------------------------------------------|
| `<aside>`       | `position="sticky"`, `top="60px"`, `display="flex"`, `flex-direction="column"`, `gap="22px"` | `class="sticky top-[60px] flex flex-col gap-[22px]"`  |
| Subtitle div    | `font-family`, `font-style="italic"`, `font-size="15px"`, `color="var(--eb-ink-faint)"`, `line-height="1.5"`, `max-width="220px"` | `class="font-serif italic text-[15px] text-eb-ink-faint leading-[1.5] max-w-[220px]"` |
| Rule div        | `height="1px"`, `background="var(--eb-rule)"`, `width="60px"`          | `class="h-px bg-eb-rule w-[60px]"`                                |
| Footer credits div | (class `mono` already present), `margin-top="auto"`, `font-size="11px"`, `color="var(--eb-ink-faint)"`, `letter-spacing="0.08px"`, `line-height="1.7"` | `class="mono mt-auto text-[11px] text-eb-ink-faint tracking-[0.08px] leading-[1.7]"` |
| `<span>` inside credits | `opacity="0.6"`                                              | `class="opacity-60"`                                               |

### 4.4 `src/lib/components/layout/PostHeader.svelte`

| Element         | Current `style:` binding                                                | Replacement                                                        |
|-----------------|-------------------------------------------------------------------------|--------------------------------------------------------------------|
| Wrapper div     | `position="sticky"`, `top="0"`, `z-index="5"`, `display="flex"`, `justify-content="space-between"`, `align-items="center"`, `padding="24px 48px"`, `background="linear-gradient(var(--eb-bg) 70%, transparent)"` | `class="sticky top-0 z-[5] flex justify-between items-center px-[48px] py-[24px] bg-[linear-gradient(var(--eb-bg)_70%,transparent)]"` |
| Back button     | `appearance="none"`, `background="transparent"`, `border="none"`, `padding="0"`, `font="inherit"`, `cursor="pointer"`, `color="var(--eb-ink-soft)"`, `display="inline-flex"`, `align-items="center"`, `gap="10px"`, `font-size="15px"`, `font-style="italic"` | `class="lnk appearance-none bg-transparent border-none p-0 font-inherit cursor-pointer text-eb-ink-soft inline-flex items-center gap-[10px] text-[15px] italic"` |

> Note: `font="inherit"` has no Tailwind equivalent — use `font-[inherit]`
> (arbitrary value) or `font-inherit` if a custom utility is added, or keep as
> a single inline style on this one element. Executor decides.

### 4.5 `src/lib/components/layout/PostFooter.svelte`

| Element         | Current `style:` binding                                                | Replacement                                                        |
|-----------------|-------------------------------------------------------------------------|--------------------------------------------------------------------|
| Wrapper div     | `margin-top="72px"`, `padding-top="22px"`, `border-top="1px solid var(--eb-rule)"`, `display="flex"`, `justify-content="space-between"`, `font-size="14px"`, `color="var(--eb-ink-faint)"`, `font-style="italic"` | `class="mt-[72px] pt-[22px] border-t border-eb-rule flex justify-between text-[14px] text-eb-ink-faint italic"` |
| Back button     | `appearance="none"`, `background="transparent"`, `border="none"`, `padding="0"`, `font="inherit"`, `cursor="pointer"`, `color="inherit"` | `class="lnk appearance-none bg-transparent border-none p-0 cursor-pointer text-inherit"` |

### 4.6 `src/lib/components/post/PostCard.svelte`

| Element         | Current `style:` binding                                                | Replacement                                                        |
|-----------------|-------------------------------------------------------------------------|--------------------------------------------------------------------|
| Root div        | `cursor="pointer"`, `display="grid"`, `grid-template-columns="36px 1fr"`, `column-gap="16px"`, `padding="22px 0"`, `border-top` (conditional, index===0), `border-bottom="1px solid var(--eb-rule)"` | `class="cursor-pointer grid gap-x-[16px] py-[22px] border-b border-eb-rule"` + conditional class for top border |
| Number `<span>` | (class `mono` present), `font-size="12px"`, `color="var(--eb-accent)"`, `letter-spacing="0.06px"`, `padding-top="6px"` | `class="mono text-[12px] text-eb-accent tracking-[0.06px] pt-[6px]"` |
| Title `<h3>`    | (class `lnk` present), `display="inline-block"`, `font-family`, `font-weight="500"`, `font-size="28px"`, `line-height="1.15"`, `margin="0 0 6px"`, `letter-spacing="-0.2px"` | `class="lnk inline-block font-serif font-medium text-[28px] leading-[1.15] mb-[6px] tracking-[-0.2px]"` |
| Dek `<p>`       | `font-family`, `font-style="italic"`, `font-size="17px"`, `color="var(--eb-ink-soft)"`, `margin="0 0 8px"`, `line-height="1.4"` | `class="font-serif italic text-[17px] text-eb-ink-soft mb-2 leading-[1.4]"` |
| Meta `<span>`   | (class `mono` present), `font-size="11px"`, `color="var(--eb-ink-faint)"`, `letter-spacing="0.06px"` | `class="mono text-[11px] text-eb-ink-faint tracking-[0.06px]"`    |

Conditional `border-top` (when `index === 0`): use Svelte's `class:` directive or a ternary in the `class` attribute rather than `style:border-top`.

**Grid template** `grid-template-columns: 36px 1fr` has no standard Tailwind shorthand. Use `[grid-template-columns:36px_1fr]` arbitrary value or add a `grid-cols-[36px_1fr]` arbitrary class. Both are acceptable.

### 4.7 `src/lib/components/post/PostListItem.svelte`

| Element         | Current `style:` binding                                                | Replacement                                                        |
|-----------------|-------------------------------------------------------------------------|--------------------------------------------------------------------|
| Root div        | `display="grid"`, `grid-template-columns="80px 1fr auto"`, `column-gap="18px"`, `padding="14px 0"`, `cursor="pointer"`, `align-items="baseline"` | `class="grid [grid-template-columns:80px_1fr_auto] gap-x-[18px] py-[14px] cursor-pointer items-baseline"` |
| Date `<span>`   | (class `mono` present), `font-size="11px"`, `color="var(--eb-ink-faint)"`, `letter-spacing="0.06px"` | `class="mono text-[11px] text-eb-ink-faint tracking-[0.06px]"`    |
| Title `<span>`  | (class `lnk` present), `font-size="20px"`, `font-family`               | `class="lnk text-[20px] font-serif"`                               |
| Read time `<span>` | (class `mono` present), `font-size="11px"`, `color="var(--eb-ink-faint)"` | `class="mono text-[11px] text-eb-ink-faint"`                   |

### 4.8 `src/lib/components/post/PostContent.svelte`

| Element         | Current `style:` binding                                                | Replacement                                                        |
|-----------------|-------------------------------------------------------------------------|--------------------------------------------------------------------|
| Wrapper div     | `font-size="19px"`, `line-height="1.72"`                               | `class="text-[19px] leading-[1.72]"`                               |
| `<p>` element   | `margin="0 0 1.2em"`, `text-wrap="pretty"`                             | `class="mb-[1.2em] [text-wrap:pretty]"`                            |

The `dropcap` class for the first paragraph is already applied via `class={i === 0 ? 'dropcap' : ''}` — no change needed.

### 4.9 `src/lib/components/ui/Wordmark.svelte`

| Element         | Current `style:` binding                                                | Replacement                                                        |
|-----------------|-------------------------------------------------------------------------|--------------------------------------------------------------------|
| Outer `<span>`  | `display="inline-flex"`, `align-items="center"`, `gap="{gap}px"` (dynamic) | `class="inline-flex items-center"` + `style="gap: {gap}px"` (keep one dynamic inline style for the prop-driven gap) |
| Inner `<span>`  | `font-family`, `font-style` (dynamic), `font-weight` (dynamic), `font-size="{size}px"` (dynamic), `letter-spacing="0.2px"` | Keep as inline styles since all four values are driven by props. Or pass Tailwind arbitrary classes built from prop values — executor decides. Static `letter-spacing` can become `tracking-[0.2px]`. |

**Rationale:** `Wordmark` has three prop-driven style values (`size`, `gap`, `italic`/`weight`) that change per usage. These cannot be expressed as static Tailwind classes. The executor may choose either (a) keep all five as inline styles unchanged on this component, or (b) extract the static ones (letter-spacing, font-family) and keep only the dynamic prop-driven ones as inline styles. Either approach is acceptable as long as zero static string values remain as `style:` bindings.

### 4.10 `src/lib/components/svg/BraidMark.svelte`

| Element         | Current `style:` binding                                                | Replacement                                                        |
|-----------------|-------------------------------------------------------------------------|--------------------------------------------------------------------|
| `<svg>`         | `display="block"`, `overflow="visible"`                                | HTML attributes `display="block" overflow="visible"` — SVG presentation attributes; keep as HTML attributes, not Tailwind |

These are SVG presentation attributes. They do not need to be Tailwind classes. The `style:` bindings should be replaced with plain HTML attributes on the `<svg>` element.

---

## 5. Theme Store — Preserved Interface

The `theme.ts` store is **not modified** by this spec. The exported types,
functions, and store values remain identical:

```typescript
export type Theme = 'light' | 'dark';
export type Palette = 'moss' | 'paper' | 'aged';
export const theme: Writable<Theme>;
export const palette: Writable<Palette>;
export function toggleTheme(): void;
export function setPalette(newPalette: Palette): void;
```

The root layout writes `data-theme={$theme}` and `data-palette={$palette}`
to the `.eb` wrapper. `data-theme` is required (CSS selects on it).
`data-palette` is kept for forward compatibility even though no CSS selector
currently keys off it.

---

## 6. Root Layout — No Structural Change

`src/routes/+layout.svelte` requires no changes. The existing markup is already
class-based:

```svelte
<div class="eb" data-theme={$theme} data-palette={$palette}>
  <slot />
</div>
```

---

## 7. Files Not Touched

- `design/` — entire folder is read-only
- `src/lib/components/svg/SunIcon.svelte` — no `style:` bindings
- `src/lib/components/svg/MoonIcon.svelte` — no `style:` bindings
- `src/lib/components/svg/ThumbIcon.svelte` — no `style:` bindings
- `src/lib/components/svg/LoopIcon.svelte` — no `style:` bindings
- `src/lib/components/ui/ThemeToggle.svelte` — no `style:` bindings
- `src/lib/components/ui/Link.svelte` — no `style:` bindings
- `src/lib/components/ui/Eyebrow.svelte` — no `style:` bindings
- `src/lib/components/ui/ThumbButton.svelte` — no `style:` bindings (uses `.thumb` class)
- All files under `src/lib/db/`, `src/lib/services/`, `src/routes/api/`
- All test files

---

## 8. Test Specifications

This is a styling migration. The testing strategy is primarily:
1. **Unit tests** for the Tailwind config (verify token names are present).
2. **Playwright visual regression tests** for the pages.
3. **Build/type-check tests** (`npm run check`, `npm run build`) as smoke tests.

There are no new API endpoints, database changes, or TypeScript type changes in
this spec.

### 8.1 Tailwind Config Tests

**File:** `tests/unit/styles/tailwind-config.test.ts`

**Test: "tailwind config includes all eb color tokens"**
- Input: Import `tailwind.config.js`
- Expected: `config.theme.extend.colors` contains keys: `eb-bg`, `eb-bg-sunk`, `eb-ink`, `eb-ink-soft`, `eb-ink-faint`, `eb-rule`, `eb-primary`, `eb-accent`, `eb-mark`, `eb-thumb-on`
- Each value must be a string matching the pattern `var(--eb-*)`

**Test: "tailwind config includes serif and mono font families"**
- Input: Import `tailwind.config.js`
- Expected: `config.theme.extend.fontFamily.serif` includes `'EB Garamond'`
- Expected: `config.theme.extend.fontFamily.mono` includes `'IBM Plex Mono'`

**Test: "tailwind config content glob covers svelte files"**
- Input: `config.content`
- Expected: Array includes a pattern that matches `src/**/*.svelte`

### 8.2 Theme File Structure Tests

**File:** `tests/unit/styles/theme-files.test.ts`

**Test: "moss theme file defines all 10 CSS custom properties in :root"**
- Input: Read `src/lib/styles/themes/moss.css` as string
- Expected: All 10 property names (`--eb-bg`, `--eb-bg-sunk`, etc.) are present in the file
- Expected: A `:root {` selector is present

**Test: "moss theme file defines all 10 CSS custom properties for dark"**
- Input: Read `src/lib/styles/themes/moss.css` as string
- Expected: `[data-theme="dark"]` selector is present
- Expected: All 10 property names appear within that block

**Test: "paper theme file defines all 10 CSS custom properties in :root"**
- Same as above for `paper.css`

**Test: "paper theme file defines all 10 CSS custom properties for dark"**
- Same as above for `paper.css`

**Test: "aged theme file defines all 10 CSS custom properties in :root"**
- Same as above for `aged.css`

**Test: "aged theme file defines all 10 CSS custom properties for dark"**
- Same as above for `aged.css`

**Test: "app.css imports exactly one theme file"**
- Input: Read `src/app.css` as string
- Expected: Contains exactly one `@import './lib/styles/themes/` line
- Expected: Does not import `design-tokens.css`

### 8.3 Component Migration Tests (static analysis)

**File:** `tests/unit/styles/no-inline-styles.test.ts`

**Test: "PostCard.svelte contains no style: bindings"**
- Input: Read `src/lib/components/post/PostCard.svelte` as string
- Expected: Zero matches for `/style:[a-z-]+=/` regex

**Test: "+page.svelte contains no style: bindings"**
- Input: Read `src/routes/+page.svelte` as string
- Expected: Zero matches for `/style:[a-z-]+=/` regex

**Test: "blog/[slug]/+page.svelte contains no style: bindings"**
- Input: Read `src/routes/blog/[slug]/+page.svelte` as string
- Expected: Zero matches for `/style:[a-z-]+=/` regex

**Test: "Sidebar.svelte contains no style: bindings"**
- Input: Read `src/lib/components/layout/Sidebar.svelte` as string
- Expected: Zero matches for `/style:[a-z-]+=/` regex

**Test: "PostHeader.svelte contains no style: bindings"**
- Input: Read `src/lib/components/layout/PostHeader.svelte` as string
- Expected: Zero matches for `/style:[a-z-]+=/` regex

**Test: "PostFooter.svelte contains no style: bindings"**
- Input: Read `src/lib/components/layout/PostFooter.svelte` as string
- Expected: Zero matches for `/style:[a-z-]+=/` regex

**Test: "PostListItem.svelte contains no style: bindings"**
- Input: Read `src/lib/components/layout/PostListItem.svelte` as string (note: path is `post/PostListItem.svelte`)
- Expected: Zero matches for `/style:[a-z-]+=/` regex

**Test: "PostContent.svelte contains no style: bindings"**
- Input: Read `src/lib/components/post/PostContent.svelte` as string
- Expected: Zero matches for `/style:[a-z-]+=/` regex

**Fixture/mock:** None required — tests read actual source files from filesystem.

**Note on Wordmark and BraidMark:** These two components are exempt from the
"zero matches" rule because they have documented legitimate exceptions (prop-
driven dynamic values, SVG presentation attributes). Tests for those two files
are not included in this suite; the auditor will manually verify them.

### 8.4 Playwright Visual Regression Tests

**File:** `tests/e2e/visual/landing.spec.ts`

**Test: "landing page light mode renders without inline style attributes on key elements"**
- Navigate to `/`
- Check that the intro paragraph, PostCard elements, and PostListItem elements do not have inline `style` HTML attributes set
- This verifies the migration actually affects rendered DOM, not just source

**Test: "landing page dark mode renders without inline style attributes on key elements"**
- Toggle theme to dark (click moon/sun button)
- Same DOM checks as above

**Test: "post page renders without inline style attributes on key elements"**
- Navigate to a post page (seed with test data or use existing fixture)
- Check h1, dek paragraph, and meta div do not have inline `style` attributes

**Test: "theme toggle changes data-theme attribute"**
- Navigate to `/`
- Expected: Root `.eb` div has `data-theme="light"` initially
- Click theme toggle
- Expected: Root `.eb` div has `data-theme="dark"`

**Fixtures:** Playwright tests require the dev server running with at least one published post in the database. If no post exists, use the existing test seed fixtures.

**Note on visual snapshots:** Full pixel-level snapshot comparison (`toHaveScreenshot()`) is desirable but not required in the initial test pass. The DOM-attribute assertions above provide sufficient structural validation. The executor may add screenshot baselines if the project has a stable visual state.

---

## 9. Validation Criteria

1. `npm run check` passes with zero TypeScript/Svelte errors after migration.
2. `npm run build` succeeds.
3. All unit tests in `tests/unit/styles/` pass.
4. Playwright tests in `tests/e2e/visual/` pass.
5. No `style:` bindings remain in the 10 files listed in section 4 (with documented exceptions for Wordmark prop-driven values and BraidMark SVG attributes).
6. All 10 CSS custom properties present in all three theme files under both `:root` and `[data-theme="dark"]`.
7. Theme toggle (light ↔ dark) works in the browser.
8. `design-tokens.css` is no longer imported anywhere in the build.
9. The `.eb`, `.lnk`, `.mono`, `.eyebrow`, `.dropcap`, `.icon-btn`, `.thumb` class names continue to function correctly.
