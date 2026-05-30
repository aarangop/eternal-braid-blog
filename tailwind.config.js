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
        '56':  '56px',
        '60':  '60px',
        '64':  '64px',
        '72':  '72px',
        '96':  '96px',
      },
    },
  },
  plugins: [],
};
