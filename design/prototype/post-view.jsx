// Shared post view — Moss palette only now (consolidated direction).
// Centered column, drop-cap on first paragraph, single thumbs-up at end,
// persistent back-link. Accepts tweak overrides for primary, accent,
// column width, and body size.

function PostView({ post, onBack, theme = 'light', onTheme,
                    primary, accent, columnWidth = 640, bodySize = 19 }) {
  const [liked, setLiked] = React.useState(false);
  const scrollRef = React.useRef(null);

  React.useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    setLiked(false);
  }, [post.id]);

  const overrideStyle = {};
  if (primary) overrideStyle['--eb-primary'] = theme === 'dark' ? primary[1] : primary[0];
  if (accent)  overrideStyle['--eb-accent']  = theme === 'dark' ? accent[1]  : accent[0];
  if (primary && theme === 'dark') overrideStyle['--eb-thumb-on'] = primary[1];
  if (primary) overrideStyle['--eb-mark'] = theme === 'dark' ? primary[1] : primary[0];

  return (
    <div
      ref={scrollRef}
      className="eb"
      data-palette="moss"
      data-theme={theme}
      style={{ width: '100%', height: '100%', overflowY: 'auto', position: 'relative', fontSize: bodySize, ...overrideStyle }}
    >
      {/* Top bar — back-link left, theme toggle right */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 5,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '24px 48px',
        background: 'linear-gradient(var(--eb-bg) 70%, transparent)',
      }}>
        <button
          onClick={onBack}
          className="lnk"
          style={{
            appearance: 'none', background: 'transparent', border: 'none', padding: 0,
            font: 'inherit', cursor: 'pointer', color: 'var(--eb-ink-soft)',
            display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: 15, fontStyle: 'italic',
          }}>
          <BraidMark width={32} height={10} period={16} strokeWidth={0.9} style={{ color: 'var(--eb-mark)' }} />
          Eternal Braid
        </button>
        <button className="icon-btn" onClick={onTheme} title="Toggle theme">
          {theme === 'light' ? <MoonIcon /> : <SunIcon />}
        </button>
      </div>

      {/* Article column */}
      <article style={{ maxWidth: columnWidth, margin: '0 auto', padding: '56px 32px 96px' }}>
        <header style={{ marginBottom: 44 }}>
          <h1 style={{
            fontFamily: '"EB Garamond", serif', fontWeight: 500, fontSize: bodySize * 2.5,
            lineHeight: 1.08, letterSpacing: -0.4, margin: '0 0 16px',
            textWrap: 'pretty',
          }}>{post.title}</h1>
          <p style={{
            fontFamily: '"EB Garamond", serif', fontStyle: 'italic', fontSize: bodySize * 1.15,
            lineHeight: 1.35, color: 'var(--eb-ink-soft)', margin: '0 0 22px',
            textWrap: 'pretty',
          }}>{post.dek}</p>
          <div className="mono" style={{ fontSize: 12, color: 'var(--eb-ink-faint)', letterSpacing: 0.06 }}>
            {post.date} &nbsp;·&nbsp; {post.readTime} min read
          </div>
        </header>

        {/* Body */}
        <div style={{ fontSize: bodySize, lineHeight: 1.72 }}>
          {post.body.map((p, i) => (
            <p
              key={i}
              className={i === 0 ? 'dropcap' : undefined}
              style={{ margin: '0 0 1.2em', textWrap: 'pretty' }}
            >{p}</p>
          ))}
        </div>

        {/* End-of-essay: thumbs + ornament */}
        <div style={{
          marginTop: 64, display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: 28,
        }}>
          <button
            className="thumb"
            data-on={liked}
            onClick={() => setLiked((v) => !v)}
            aria-label={liked ? 'Thank you' : 'Mark as appreciated'}
            title={liked ? 'Thank you' : 'A small private signal'}
          >
            <ThumbIcon on={liked} />
          </button>
          <div style={{ color: 'var(--eb-mark)', opacity: 0.7 }}>
            <BraidMark width={80} height={12} period={20} strokeWidth={1.0} />
          </div>
        </div>

        {/* Footer back link */}
        <div style={{
          marginTop: 72, paddingTop: 22, borderTop: '1px solid var(--eb-rule)',
          display: 'flex', justifyContent: 'space-between',
          fontSize: 14, color: 'var(--eb-ink-faint)', fontStyle: 'italic',
        }}>
          <button
            className="lnk"
            onClick={onBack}
            style={{ appearance: 'none', background: 'transparent', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer', color: 'inherit' }}
          >
            ← back to all texts
          </button>
          <span>Andres &middot; {new Date().getFullYear()}</span>
        </div>
      </article>
    </div>
  );
}

Object.assign(window, { PostView });
