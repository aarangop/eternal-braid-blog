// Wireframes — low-fi grayscale layouts indicating content regions only.
// No real type sizes, no color tokens. Solid shapes + monospace annotations.

const WF_COLORS = {
  bg:    '#f6f5f1',
  ink:   '#1f1d1a',
  block: '#cdc8be',
  blockDark: '#a7a297',
  note:  '#5e574a',
  faint: '#a09a8d',
};
const WF_MONO = '"IBM Plex Mono", ui-monospace, monospace';

// ── primitives ───────────────────────────────────────────────
function WFBlock({ h, w = '100%', dark = false, style }) {
  return <div style={{ width: w, height: h, background: dark ? WF_COLORS.blockDark : WF_COLORS.block, borderRadius: 2, ...style }} />;
}
function WFLine({ width = '100%', height = 6, style }) {
  return <div style={{ width, height, background: WF_COLORS.block, borderRadius: 2, ...style }} />;
}
function WFNote({ children, style }) {
  return (
    <div style={{
      fontFamily: WF_MONO, fontSize: 11, color: WF_COLORS.note,
      letterSpacing: 0.04, textTransform: 'uppercase', ...style,
    }}>{children}</div>
  );
}
function WFCallout({ children, x, y, w = 180, anchor = 'left' }) {
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width: w,
      fontFamily: WF_MONO, fontSize: 11, color: WF_COLORS.note,
      lineHeight: 1.5, textAlign: anchor,
    }}>{children}</div>
  );
}

// ── LANDING WIREFRAME ────────────────────────────────────────
function WireframeLanding() {
  return (
    <div style={{
      width: '100%', height: '100%', background: WF_COLORS.bg,
      color: WF_COLORS.ink, padding: '48px 64px', overflow: 'hidden', position: 'relative',
    }}>
      <WFNote style={{ marginBottom: 32 }}>WF · LANDING · 1440 × 1000</WFNote>

      {/* page frame */}
      <div style={{ maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 32 }}>

        {/* top: wordmark + theme toggle */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <WFBlock w={160} h={18} />
          <div style={{ display: 'flex', gap: 8 }}>
            <WFBlock w={26} h={26} dark />
          </div>
        </div>

        {/* intro */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <WFNote>INTRO PARAGRAPH · 2–4 SENTENCES · ANDRES'S VOICE</WFNote>
          <WFLine width="100%" />
          <WFLine width="100%" />
          <WFLine width="92%" />
          <WFLine width="68%" />
        </div>

        {/* pinned */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <WFNote>PINNED ESSAYS · 3 ITEMS</WFNote>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 14, borderBottom: `1px solid ${WF_COLORS.faint}` }}>
              <WFBlock w="62%" h={16} dark />
              <WFLine width="80%" height={5} />
            </div>
          ))}
        </div>

        {/* recent */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <WFNote>RECENT · CHRONOLOGICAL LIST · DATE LEFT, TITLE RIGHT</WFNote>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <WFBlock w={48} h={12} />
              <WFBlock w={`${50 + ((i * 7) % 25)}%`} h={14} />
            </div>
          ))}
        </div>

        {/* footer */}
        <div style={{ marginTop: 20, paddingTop: 18, borderTop: `1px solid ${WF_COLORS.faint}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <WFBlock w={60} h={10} />
          <WFBlock w={80} h={10} />
        </div>
      </div>

      {/* callouts in the wide margin */}
      <WFCallout x={64} y={132} w={180}>
        ← clickable post links<br />navigate to post page
      </WFCallout>
      <WFCallout x={64} y={258} w={180}>
        author's 3 pinned essays.<br />title + 1-line dek.
      </WFCallout>
      <WFCallout x={64} y={500} w={180}>
        archive list. date<br />in mono, title in serif.
      </WFCallout>
      <WFCallout x={64} y={720} w={180}>
        no nav, no search, no tags.<br />intentionally bare.
      </WFCallout>

      <WFCallout x="auto" y={48} w={200} style={{ right: 64, left: 'auto', textAlign: 'right' }}>
        light / dark toggle.<br />persists locally.
      </WFCallout>
    </div>
  );
}

// ── POST WIREFRAME ───────────────────────────────────────────
function WireframePost() {
  return (
    <div style={{
      width: '100%', height: '100%', background: WF_COLORS.bg,
      color: WF_COLORS.ink, padding: '48px 64px', overflow: 'hidden', position: 'relative',
    }}>
      <WFNote style={{ marginBottom: 32 }}>WF · POST · 1440 × 1400</WFNote>

      <div style={{ maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 28 }}>

        {/* top — back link + wordmark */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <WFBlock w={120} h={14} />
          <WFBlock w={26} h={26} dark />
        </div>

        {/* title block */}
        <div style={{ marginTop: 60, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <WFBlock w="92%" h={42} dark />
          <WFBlock w="64%" h={20} />
          <div style={{ display: 'flex', gap: 12, marginTop: 6 }}>
            <WFBlock w={90} h={10} />
            <WFBlock w={70} h={10} />
          </div>
        </div>

        {/* body */}
        <div style={{ marginTop: 30, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {/* first para with drop-cap region */}
          <div style={{ display: 'flex', gap: 10 }}>
            <WFBlock w={48} h={56} dark />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <WFLine width="100%" /><WFLine width="98%" /><WFLine width="100%" />
              <WFLine width="94%" /><WFLine width="62%" />
            </div>
          </div>
          {/* later paragraphs */}
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <WFLine /><WFLine /><WFLine width="96%" /><WFLine width="80%" />
          </div>
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <WFLine /><WFLine width="92%" /><WFLine width="78%" />
          </div>
        </div>

        {/* thumb + divider */}
        <div style={{ marginTop: 36, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
          <WFBlock w={56} h={56} dark style={{ borderRadius: 999 }} />
          <WFBlock w={28} h={6} />
        </div>

        {/* footer */}
        <div style={{ marginTop: 28, paddingTop: 18, borderTop: `1px solid ${WF_COLORS.faint}`, display: 'flex', justifyContent: 'space-between' }}>
          <WFBlock w={120} h={10} />
          <WFBlock w={60} h={10} />
        </div>
      </div>

      <WFCallout x={64} y={140} w={200}>
        ← persistent back-link<br />“← Eternal Braid”
      </WFCallout>
      <WFCallout x={64} y={260} w={200}>
        title 44–52pt serif.<br />italic dek below.<br />meta in mono.
      </WFCallout>
      <WFCallout x={64} y={420} w={200}>
        drop-cap on first<br />paragraph only.
      </WFCallout>
      <WFCallout x={64} y={760} w={200}>
        single thumbs-up.<br />no count, no comments,<br />no tags.
      </WFCallout>
    </div>
  );
}

Object.assign(window, { WireframeLanding, WireframePost });
