# Eternal Braid — Design System &amp; Prototype

A personal reading-room for essays on philosophy, consciousness, intelligence,
mathematics, music, and the strange loops between them. Author: **Andres**.

This bundle is the input for the coding project. It contains:

- a **design system** (typography, color, components, motif)
- **wireframes** (landing + post)
- a **live prototype** of the landing &amp; post pages (Moss &amp; Amber, the
  chosen palette, light + dark)

Open `index.html` to view everything in a pannable canvas.

---

## Direction

- **Minimal, flat.** No surfaces, no cards, no shadows. Only space.
- **Reading-first.** A column of body text is the hero of every page.
- **No tags, no comments, no search, no nav.** Intentionally bare.
- **One interaction per essay:** a single thumbs-up at the end. No count.

## Layout · landing

```
┌───────────────┬─────────────────────────────┬────┐
│ wordmark      │  intro paragraph (30/40)    │    │
│ subtitle      │                             │    │
│ rule          │                             │    │
│ theme toggle  │  EYEBROW · pinned           │    │
│               │  01  Title                  │    │
│ ANDRES · 2026 │      italic dek             │    │
│               │      DATE · 9 MIN           │    │
│               │  02  Title                  │    │
│               │      …                      │    │
│               │  03  Title                  │    │
│               │      …                      │    │
│               │                             │    │
│               │  EYEBROW · recent           │    │
│               │  date  title         5m     │    │
│               │  date  title         8m     │    │
│               │  …                          │    │
│               │                             │    │
│               │  ~ braid mark ~             │    │
└───────────────┴─────────────────────────────┴────┘
   260px aside    main column (default 640)    60px
```

- Grid: `260px minmax(0, 640px) 60px` with 56px gaps, 60/64px page padding.
- Left column is `position: sticky` so the wordmark / theme toggle stay
  visible as you scroll.
- Pinned essays sit in a hairline-ruled vertical stack — top and bottom
  rules, no fills.
- Recent posts are a three-column grid: monospace date, serif title,
  monospace reading time.

## Layout · post

```
[braid] Eternal Braid                                  [moon/sun toggle]
                ───────────────────────────────────
                   Title (48pt, serif, 500)
                   Italic dek (22pt, ink-soft)
                   DATE · X MIN READ (mono, faint)
                ───────────────────────────────────
                   Drop-cap body paragraph 1
                   Body paragraph 2
                   …
                ───────────────────────────────────
                            [ 👍 ]
                          ~ braid ~
                ───────────────────────────────────
                ← back to all texts   Andres · 2026
```

- Single centered column, max width 640px (configurable).
- Drop-cap on the first paragraph only — colored with `--eb-primary`.
- Sticky top bar fades into background.
- Single thumbs-up button at the end. Tap fills it solid green
  (`--eb-thumb-on`). No count. Stateful per-session only — the signal is
  for the reader, not the author.

---

## Design tokens

### Palette · Moss &amp; Amber

| Token              | Light                       | Dark                         |
|---                 |---                          |---                           |
| `--eb-bg`          | `oklch(96% 0.012 92)`       | `oklch(20% 0.010 80)`        |
| `--eb-bg-sunk`     | `oklch(93% 0.014 92)`       | `oklch(24% 0.010 80)`        |
| `--eb-ink`         | `oklch(22% 0.015 75)`       | `oklch(89% 0.014 92)`        |
| `--eb-ink-soft`    | `oklch(40% 0.018 75)`       | `oklch(70% 0.012 92)`        |
| `--eb-ink-faint`   | `oklch(60% 0.015 75)`       | `oklch(52% 0.010 92)`        |
| `--eb-rule`        | `oklch(85% 0.012 90)`       | `oklch(32% 0.012 90)`        |
| `--eb-primary`     | `oklch(42% 0.060 145)` moss | `oklch(72% 0.080 150)`       |
| `--eb-accent`      | `oklch(60% 0.130 70)` amber | `oklch(78% 0.110 75)`        |
| `--eb-mark`        | `oklch(50% 0.060 130)`      | `oklch(70% 0.060 140)`       |
| `--eb-thumb-on`    | `oklch(48% 0.080 145)`      | `oklch(76% 0.090 150)`       |

Two more palettes (Paper &amp; Chestnut, Aged Olive &amp; Sienna) live in
`styles.css` under `[data-palette="paper"]` and `[data-palette="aged"]`
respectively, in case they're useful later.

### Type

| Role          | Family             | Size | Weight | Style    | Line  |
|---            |---                 |---   |---     |---       |---    |
| Display       | EB Garamond        | 64   | 500    | roman    | 1.00  |
| H1 / post     | EB Garamond        | 48   | 500    | roman    | 1.08  |
| Dek           | EB Garamond        | 22   | 400    | italic   | 1.35  |
| H2            | EB Garamond        | 30   | 500    | roman    | 1.20  |
| Intro lede    | EB Garamond        | 30   | 400    | roman    | 1.36  |
| Body          | EB Garamond        | 19   | 400    | roman    | 1.72  |
| Recent link   | EB Garamond        | 20   | 400    | roman    | 1.4   |
| Meta / dates  | IBM Plex Mono      | 11–12| 400    | roman    | 1.4   |
| Eyebrow       | IBM Plex Mono      | 11   | 400    | uppercase, +0.18em letter-spacing |
| Drop cap      | EB Garamond        | 4.2em| 600    | first-letter, color `--eb-primary` |

Features: `'kern', 'liga', 'onum'` site-wide; `'tnum'` on the `.mono` class.

### Spacing &amp; rhythm

- Page padding: `60px 64px 96px` (top right-left bottom).
- Section separation: 64–72px between regions.
- Inline gap between list items: 14–22px.
- Hairline rule: `1px solid var(--eb-rule)`.
- No box shadows, no rounded cards. The only rounded thing is the thumbs
  button (circular).

### Motif · braid

Three sine strands at 120° phase offset, rendered as SVG paths. Used:

- in the wordmark, alongside the italic "Eternal Braid" text
- at the bottom of the landing page as a footer ornament
- at the end of each essay, beneath the thumbs button
- in the post page back-link, prefixing "Eternal Braid"

Implementation lives in `braid.jsx` → `BraidMark`. Tunable `width`,
`height`, `period`, `strokeWidth`, `samples`.

### Components

- **Wordmark** — braid + italic serif "Eternal Braid"
- **`.icon-btn`** — 32×32 circular outline button; theme toggle
- **`.thumb`** — 56px circular outline button; `data-on="true"` fills it
  with `--eb-thumb-on`
- **`.lnk`** — animated underline link (0% → 100% on hover, fades to
  `--eb-primary`)
- **`.eyebrow`** — small-cap monospace section label
- **`.dropcap`** — `:first-letter` rule for opening paragraphs
- **`.mono`** — monospace utility class

---

## Posts

Each post is `{ id, title, dek, date, readTime, pinned? }`. Body is an
array of paragraph strings — no headings, no inline asides. The first
paragraph gets the drop-cap automatically. Sample content is in
`posts-data.jsx`.

## Files

```
index.html              entry point; pulls in the canvas
styles.css              base tokens, palettes, base typography
braid.jsx               BraidMark, Wordmark, icons (Sun/Moon/Thumb/Loop)
posts-data.jsx          POSTS array + SAMPLE_POST body
design-system.jsx       type / palette / components artboards
wireframes.jsx          landing + post wireframe artboards
landing-b.jsx           the chosen landing (LandingB)
post-view.jsx           the post template (PostView)
app.jsx                 composes the DesignCanvas
design-canvas.jsx       pannable canvas wrapper (starter component)
```

When porting to a real codebase you will likely only need: `styles.css`,
`braid.jsx`, `landing-b.jsx`, `post-view.jsx`. The rest is presentation
scaffolding for review.

## Interactions in the prototype

- Click any post title (landing) → enters the post page.
- ← Eternal Braid (post) → returns to landing.
- Theme toggle (sun/moon, top-right) flips light ↔ dark for that artboard.
- Thumbs-up at the end of a post — single tap, fills, no count.

---

Written quietly, when there's something I haven't been able to put down.
— Andres
