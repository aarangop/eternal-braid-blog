// Braid motif — three sine strands at 120° phase offset.
// The over/under illusion comes from z-order of the strokes.

function BraidMark({
  width = 64,
  height = 14,
  period = 28,
  stroke,
  strokeWidth = 1.1,
  strands = 3,
  samples = 80,
  className,
  style,
}) {
  const yMid = height / 2;
  const amp = height / 2 - strokeWidth;
  const paths = [];
  for (let s = 0; s < strands; s++) {
    const phase = (s * 2 * Math.PI) / strands;
    let d = '';
    for (let i = 0; i <= samples; i++) {
      const x = (i / samples) * width;
      const y = yMid + amp * Math.sin((x / period) * 2 * Math.PI + phase);
      d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2) + ' ';
    }
    paths.push(d);
  }
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      style={{ display: 'block', overflow: 'visible', ...style }}
      aria-hidden="true"
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={stroke || 'currentColor'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

// Wordmark — braid + serif italic.
function Wordmark({ size = 16, gap = 10, color, italic = true, weight = 500 }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap, color: color || 'inherit' }}>
      <BraidMark width={size * 2.6} height={size * 0.85} period={size * 1.4} strokeWidth={size * 0.06} />
      <span style={{
        fontFamily: '"EB Garamond", serif',
        fontStyle: italic ? 'italic' : 'normal',
        fontWeight: weight,
        fontSize: size,
        letterSpacing: 0.2,
      }}>Eternal Braid</span>
    </span>
  );
}

// Sun / moon icons for the theme toggle.
function SunIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <circle cx="8" cy="8" r="2.6" />
      <g strokeLinecap="round">
        <path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M3.4 12.6l1.3-1.3M11.3 4.7l1.3-1.3" />
      </g>
    </svg>
  );
}
function MoonIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M11.5 9.8a4.6 4.6 0 0 1-5.3-5.3 4.7 4.7 0 1 0 5.3 5.3z" />
    </svg>
  );
}

// Tiny thumbs-up — outlined; filled on `on`.
function ThumbIcon({ size = 22, on = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24"
      fill={on ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.5 21V9.5l4.2-6.6c.5-.7 1.5-.9 2.2-.4.5.3.7.8.6 1.4L15.3 9h5.1c1 0 1.7.9 1.5 1.9l-1.6 7.8c-.2 1-1 1.7-2 1.7H9.5z" />
      <path d="M9.5 9.5H4.8c-.6 0-1 .4-1 1V20c0 .6.4 1 1 1h4.7" />
    </svg>
  );
}

// Tiny knot / strange-loop ornament — used as section divider.
function LoopDivider({ width = 22, color }) {
  return (
    <svg width={width} height={width * 0.6} viewBox="0 0 22 14" fill="none"
      stroke={color || 'currentColor'} strokeWidth="0.9" strokeLinecap="round" aria-hidden="true">
      <path d="M2 7 C 2 3, 6 3, 8 7 S 14 11, 14 7 S 20 3, 20 7" />
      <path d="M11 4 v 6" opacity="0.6" />
    </svg>
  );
}

Object.assign(window, { BraidMark, Wordmark, SunIcon, MoonIcon, ThumbIcon, LoopDivider });
