// Design system artboards: type specimen, palettes (3 × light/dark), components.

// ── shared helpers ───────────────────────────────────────────
function DSFrame({ palette = 'moss', theme = 'light', children, pad = 56, style }) {
  return (
    <div className="eb" data-palette={palette} data-theme={theme}
      style={{ width: '100%', height: '100%', padding: pad, overflow: 'hidden', ...style }}>
      {children}
    </div>
  );
}

function DSLabel({ children, style }) {
  return (
    <div className="eyebrow" style={{ marginBottom: 24, ...style }}>{children}</div>
  );
}

// ── TYPE SPECIMEN ────────────────────────────────────────────
function TypeSpecimen() {
  return (
    <DSFrame>
      <DSLabel>Typography · EB Garamond + IBM Plex Mono</DSLabel>

      <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', columnGap: 32, rowGap: 28, alignItems: 'baseline' }}>
        <div className="eyebrow">Display</div>
        <div style={{ fontFamily: '"EB Garamond", serif', fontSize: 64, lineHeight: 1.0, letterSpacing: -0.5, fontWeight: 500 }}>
          Eternal Braid
        </div>

        <div className="eyebrow">Title H1</div>
        <div style={{ fontFamily: '"EB Garamond", serif', fontSize: 44, lineHeight: 1.1, letterSpacing: -0.3, fontWeight: 500 }}>
          The lump of matter that knows
        </div>

        <div className="eyebrow">Dek · italic</div>
        <div style={{ fontFamily: '"EB Garamond", serif', fontSize: 24, lineHeight: 1.3, fontStyle: 'italic', color: 'var(--eb-ink-soft)' }}>
          On the queer fact of self-aware stuff.
        </div>

        <div className="eyebrow">Section H2</div>
        <div style={{ fontFamily: '"EB Garamond", serif', fontSize: 30, lineHeight: 1.2, fontWeight: 500 }}>
          A few essays worth returning to
        </div>

        <div className="eyebrow">Body · 19/31</div>
        <div style={{ fontFamily: '"EB Garamond", serif', fontSize: 19, lineHeight: 1.62, maxWidth: 620 }}>
          Hofstadter writes about strange loops; I find I cannot really write about anything else for very long. Whatever I sit down to consider — a piece of music, a proof I half-remember, a person I love — eventually I notice the loop closing somewhere inside it.
        </div>

        <div className="eyebrow">Meta · mono</div>
        <div className="mono" style={{ fontSize: 13, letterSpacing: 0.04, color: 'var(--eb-ink-soft)' }}>
          May 18, 2026 &nbsp;·&nbsp; 9 min read
        </div>

        <div className="eyebrow">Eyebrow</div>
        <div className="eyebrow" style={{ marginBottom: 0 }}>Pinned essays</div>
      </div>

      {/* Scale ruler */}
      <div style={{ position: 'absolute', right: 56, bottom: 48, fontFamily: '"IBM Plex Mono", monospace', fontSize: 11, color: 'var(--eb-ink-faint)', textAlign: 'right', letterSpacing: 0.08 }}>
        <div>11 · 13 · 15 · 19 · 24 · 30 · 44 · 64</div>
        <div style={{ marginTop: 4, opacity: 0.7 }}>scale, in points</div>
      </div>
    </DSFrame>
  );
}

// ── PALETTES (one artboard per theme variant) ───────────────
function PaletteSwatches({ palette }) {
  const tokens = [
    ['Background',  '--eb-bg'],
    ['Sunk',        '--eb-bg-sunk'],
    ['Ink',         '--eb-ink'],
    ['Ink · soft',  '--eb-ink-soft'],
    ['Ink · faint', '--eb-ink-faint'],
    ['Rule',        '--eb-rule'],
    ['Primary',     '--eb-primary'],
    ['Accent',      '--eb-accent'],
  ];
  const names = {
    moss:  ['Moss & Amber',       'Deep moss · late afternoon amber'],
    paper: ['Paper & Chestnut',   'Cream paper · forest · chestnut'],
    aged:  ['Aged Olive & Sienna','Aged page · deep olive · burnt sienna'],
  };
  const [title, sub] = names[palette];

  return (
    <>
      <DSLabel>Palette &middot; {title}</DSLabel>

      <div style={{
        fontFamily: '"EB Garamond", serif', fontSize: 36, lineHeight: 1.1,
        fontWeight: 500, letterSpacing: -0.2, marginBottom: 6,
      }}>{title}</div>
      <div style={{ fontFamily: '"EB Garamond", serif', fontStyle: 'italic', fontSize: 18, color: 'var(--eb-ink-soft)', marginBottom: 28 }}>
        {sub}
      </div>

      {/* Sample paragraph using the palette */}
      <div style={{ maxWidth: 540, marginBottom: 36, fontSize: 17, lineHeight: 1.6 }}>
        <span style={{ color: 'var(--eb-primary)' }}>A braid is what I keep seeing.</span>{' '}
        Three strands, none sufficient on its own, none ever quite touching except where they cross — and yet, somewhere in the crossing, a small <a className="lnk" style={{ color: 'var(--eb-accent)' }}>picture of how the world holds itself together</a>.
      </div>

      {/* Token grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, maxWidth: 720 }}>
        {tokens.map(([name, v]) => (
          <div key={v}>
            <div style={{
              width: '100%', aspectRatio: '1.6 / 1', borderRadius: 2,
              background: `var(${v})`,
              border: '1px solid var(--eb-rule)',
            }} />
            <div className="mono" style={{ fontSize: 11, marginTop: 6, color: 'var(--eb-ink-soft)', letterSpacing: 0.02 }}>{name}</div>
            <div className="mono" style={{ fontSize: 10, color: 'var(--eb-ink-faint)' }}>{v}</div>
          </div>
        ))}
      </div>
    </>
  );
}

function PaletteArtboard({ palette, theme }) {
  return (
    <DSFrame palette={palette} theme={theme}>
      <PaletteSwatches palette={palette} />
    </DSFrame>
  );
}

// ── COMPONENTS ──────────────────────────────────────────────
function ComponentsArtboard() {
  return (
    <DSFrame>
      <DSLabel>Components &amp; motif</DSLabel>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 56, rowGap: 36 }}>

        {/* WORDMARK */}
        <section>
          <div className="eyebrow" style={{ marginBottom: 12 }}>Wordmark</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <Wordmark size={26} />
            <Wordmark size={18} />
            <Wordmark size={13} italic={false} />
          </div>
        </section>

        {/* BRAID MOTIF */}
        <section>
          <div className="eyebrow" style={{ marginBottom: 12 }}>Braid motif</div>
          <div style={{ color: 'var(--eb-mark)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <BraidMark width={220} height={28} period={50} strokeWidth={1.4} />
            <BraidMark width={160} height={18} period={36} strokeWidth={1.1} />
            <BraidMark width={90}  height={12} period={22} strokeWidth={0.9} />
          </div>
          <div style={{ fontStyle: 'italic', fontSize: 14, color: 'var(--eb-ink-faint)', marginTop: 14, maxWidth: 320 }}>
            Three sine strands at 120° phase. Used as the wordmark glyph and as a section divider at the bottom of long pages.
          </div>
        </section>

        {/* CONTROLS */}
        <section>
          <div className="eyebrow" style={{ marginBottom: 12 }}>Controls</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <button className="icon-btn" title="Theme"><SunIcon /></button>
            <button className="icon-btn" title="Theme"><MoonIcon /></button>
            <button className="thumb" data-on="false"><ThumbIcon /></button>
            <button className="thumb" data-on="true"><ThumbIcon on /></button>
          </div>
          <div style={{ fontStyle: 'italic', fontSize: 14, color: 'var(--eb-ink-faint)', marginTop: 12 }}>
            Theme toggle &nbsp;·&nbsp; thumbs-up (private, no count).
          </div>
        </section>

        {/* LINKS */}
        <section>
          <div className="eyebrow" style={{ marginBottom: 12 }}>Links · post row</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <a className="lnk" style={{ fontSize: 18 }}>The lump of matter that knows</a>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
              <span className="mono" style={{ fontSize: 12, color: 'var(--eb-ink-faint)', width: 50 }}>May 18</span>
              <a className="lnk" style={{ fontSize: 18 }}>Hofstadter's mirror</a>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
              <span className="mono" style={{ fontSize: 12, color: 'var(--eb-ink-faint)', width: 50 }}>Apr 04</span>
              <a className="lnk" style={{ fontSize: 18 }}>The fugue as a model for thought</a>
            </div>
          </div>
        </section>

        {/* SPACING / RULES */}
        <section style={{ gridColumn: '1 / span 2' }}>
          <div className="eyebrow" style={{ marginBottom: 12 }}>Rules &amp; rhythm</div>
          <div style={{ borderTop: '1px solid var(--eb-rule)', paddingTop: 14, color: 'var(--eb-ink-faint)', fontStyle: 'italic', fontSize: 14 }}>
            Hairline rule · 1px var(--eb-rule). Reserved for footers and section breaks. Body uses no boxes, no cards — only space.
          </div>
          <div style={{ marginTop: 24, display: 'flex', alignItems: 'center', gap: 20, color: 'var(--eb-mark)' }}>
            <LoopDivider width={28} />
            <span className="mono" style={{ fontSize: 11, color: 'var(--eb-ink-faint)', letterSpacing: 0.08 }}>END-OF-PAGE ORNAMENT</span>
          </div>
        </section>

      </div>
    </DSFrame>
  );
}

Object.assign(window, { TypeSpecimen, PaletteArtboard, ComponentsArtboard });
