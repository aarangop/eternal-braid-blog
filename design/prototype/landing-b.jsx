// Landing variant B — "Tufte Margins"
// Wide left column for nav / wordmark / metadata; right column for the
// actual reading content. Moss & Amber palette. Dates sit in the margin
// next to each title — Tufte sidenote feeling.
//
// Accepts tweak overrides (primary, accent, columnWidth, bodySize) which
// get applied as CSS-variable overrides on the .eb root and as inline sizes.

const INTRO_TEXT_B =
  "I'm a lump of matter that somehow knows it exists — and I find that deeply weird. I write about that weirdness: consciousness, meaning, AI, philosophy, and the strange loops connecting them all.";

function LandingB({ primary, accent, columnWidth = 640, bodySize = 19 }) {
  const [theme, setTheme] = React.useState('light');
  const [postId, setPostId] = React.useState(null);

  const pinned = POSTS.filter((p) => p.pinned);
  const recent = POSTS.filter((p) => !p.pinned);

  // primary/accent are [light, dark] pairs (or undefined → fall through to
  // the stylesheet defaults).
  const overrideStyle = {};
  if (primary) overrideStyle['--eb-primary'] = theme === 'dark' ? primary[1] : primary[0];
  if (accent)  overrideStyle['--eb-accent']  = theme === 'dark' ? accent[1]  : accent[0];
  // thumbs-on follows the active primary in dark; stays accent-aligned in light.
  if (primary && theme === 'dark') overrideStyle['--eb-thumb-on'] = primary[1];
  if (primary) overrideStyle['--eb-mark'] = theme === 'dark' ? primary[1] : primary[0];

  if (postId) {
    return (
      <PostView
        post={SAMPLE_POST}
        onBack={() => setPostId(null)}
        theme={theme}
        onTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        primary={primary}
        accent={accent}
        columnWidth={columnWidth}
        bodySize={bodySize}
      />
    );
  }

  return (
    <div className="eb" data-palette="moss" data-theme={theme}
      style={{ width: '100%', height: '100%', overflowY: 'auto', position: 'relative', fontSize: bodySize, ...overrideStyle }}>

      <div style={{
        display: 'grid',
        gridTemplateColumns: `260px minmax(0, ${columnWidth}px) 60px`,
        gap: 56,
        padding: '60px 64px 96px',
        maxWidth: 1080,
        margin: '0 auto',
        alignItems: 'start',
      }}>

        {/* LEFT MARGIN — wordmark stack */}
        <aside style={{ position: 'sticky', top: 60, display: 'flex', flexDirection: 'column', gap: 22 }}>
          <Wordmark size={17} />
          <div style={{
            fontFamily: '"EB Garamond", serif', fontStyle: 'italic',
            fontSize: 15, color: 'var(--eb-ink-faint)', lineHeight: 1.5,
            maxWidth: 220,
          }}>
            Essays on consciousness, mathematics, music, and the strange loops between them.
          </div>
          <div style={{ height: 1, background: 'var(--eb-rule)', width: 60 }} />
          <button className="icon-btn" onClick={() => setTheme((t) => t === 'light' ? 'dark' : 'light')} title="Toggle theme">
            {theme === 'light' ? <MoonIcon /> : <SunIcon />}
          </button>
          <div className="mono" style={{
            marginTop: 'auto', fontSize: 11, color: 'var(--eb-ink-faint)',
            letterSpacing: 0.08, lineHeight: 1.7,
          }}>
            ANDRES &middot; 2026<br />
            <span style={{ opacity: 0.6 }}>no tags · no comments</span>
          </div>
        </aside>

        {/* MAIN COLUMN */}
        <main style={{ minWidth: 0 }}>

          {/* Intro */}
          <p style={{
            fontFamily: '"EB Garamond", serif',
            fontSize: bodySize * 1.55, lineHeight: 1.36, letterSpacing: -0.2,
            margin: '0 0 64px', textWrap: 'pretty',
          }}>{INTRO_TEXT_B}</p>

          {/* Pinned — full-width */}
          <section>
            <div className="eyebrow" style={{ marginBottom: 22 }}>A few worth starting with</div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {pinned.map((p, i) => (
                <article key={p.id}
                  onClick={() => setPostId(p.id)}
                  style={{
                    cursor: 'pointer',
                    display: 'grid',
                    gridTemplateColumns: '36px 1fr',
                    columnGap: 16,
                    padding: '22px 0',
                    borderTop: i === 0 ? '1px solid var(--eb-rule)' : undefined,
                    borderBottom: '1px solid var(--eb-rule)',
                  }}>
                  <span className="mono" style={{
                    fontSize: 12, color: 'var(--eb-accent)', letterSpacing: 0.06,
                    paddingTop: 6,
                  }}>{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3 className="lnk" style={{
                      display: 'inline-block',
                      fontFamily: '"EB Garamond", serif', fontWeight: 500,
                      fontSize: bodySize * 1.47, lineHeight: 1.15, margin: '0 0 6px',
                      letterSpacing: -0.2,
                    }}>{p.title}</h3>
                    <p style={{
                      fontFamily: '"EB Garamond", serif', fontStyle: 'italic',
                      fontSize: bodySize * 0.9, color: 'var(--eb-ink-soft)',
                      margin: '0 0 8px', lineHeight: 1.4,
                    }}>{p.dek}</p>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--eb-ink-faint)', letterSpacing: 0.06 }}>
                      {p.date.toUpperCase()} &nbsp;·&nbsp; {p.readTime} MIN
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Recent — dates in left margin, titles to the right */}
          <section style={{ marginTop: 72 }}>
            <div className="eyebrow" style={{ marginBottom: 22 }}>Recent</div>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {recent.map((p) => (
                <li key={p.id} onClick={() => setPostId(p.id)}
                  style={{
                    display: 'grid', gridTemplateColumns: '80px 1fr auto',
                    columnGap: 18, padding: '14px 0', cursor: 'pointer',
                    alignItems: 'baseline',
                  }}>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--eb-ink-faint)', letterSpacing: 0.06 }}>
                    {p.short.toUpperCase()} {p.date.split(' ')[1].replace(',', '')}
                  </span>
                  <a className="lnk" style={{ fontSize: bodySize * 1.05, fontFamily: '"EB Garamond", serif' }}>{p.title}</a>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--eb-ink-faint)' }}>{p.readTime}m</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Footer ornament */}
          <div style={{
            marginTop: 96, display: 'flex', justifyContent: 'flex-start',
            color: 'var(--eb-mark)', opacity: 0.55,
          }}>
            <BraidMark width={60} height={10} period={18} strokeWidth={0.9} />
          </div>
        </main>

        <div /> {/* right gutter spacer for visual symmetry */}
      </div>
    </div>
  );
}

Object.assign(window, { LandingB });
