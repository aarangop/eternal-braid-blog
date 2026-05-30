// Contract: specifications/05_tailwind_migration/contract.md — Section 8.1

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { pathToFileURL } from 'url';

const CONFIG_PATH = resolve(process.cwd(), 'tailwind.config.js');

// Dynamically import the Tailwind config (it is an ES module with default export)
async function loadConfig(): Promise<Record<string, unknown>> {
  const url = pathToFileURL(CONFIG_PATH).href;
  const mod = await import(/* @vite-ignore */ url);
  return mod.default as Record<string, unknown>;
}

const ALL_EB_COLOR_KEYS = [
  'eb-bg',
  'eb-bg-sunk',
  'eb-ink',
  'eb-ink-soft',
  'eb-ink-faint',
  'eb-rule',
  'eb-primary',
  'eb-accent',
  'eb-mark',
  'eb-thumb-on'
] as const;

describe('tailwind.config.js — contract section 8.1', () => {
  it('tailwind config includes all eb color tokens', async () => {
    // Contract: config.theme.extend.colors must contain all 10 eb-* keys,
    // each with a value matching var(--eb-*)
    const config = await loadConfig();
    const theme = config.theme as Record<string, unknown>;
    expect(theme, 'tailwind.config.js must have a "theme" key').toBeDefined();

    const extend = theme.extend as Record<string, unknown>;
    expect(extend, 'theme must have an "extend" key').toBeDefined();

    const colors = extend.colors as Record<string, string>;
    expect(colors, 'theme.extend must have a "colors" key').toBeDefined();

    for (const key of ALL_EB_COLOR_KEYS) {
      expect(
        colors[key],
        `theme.extend.colors["${key}"] must be defined`
      ).toBeDefined();

      // Each value must match the pattern var(--eb-*)
      expect(
        colors[key],
        `theme.extend.colors["${key}"] must be a var(--eb-*) reference, got: ${colors[key]}`
      ).toMatch(/^var\(--eb-/);
    }
  });

  it('tailwind config includes serif and mono font families', async () => {
    // Contract: config.theme.extend.fontFamily.serif must include 'EB Garamond'
    //           config.theme.extend.fontFamily.mono  must include 'IBM Plex Mono'
    const config = await loadConfig();
    const theme = config.theme as Record<string, unknown>;
    const extend = theme.extend as Record<string, unknown>;
    const fontFamily = extend.fontFamily as Record<string, string[]>;

    expect(fontFamily, 'theme.extend must have a "fontFamily" key').toBeDefined();

    const serifFonts = fontFamily.serif;
    expect(serifFonts, 'theme.extend.fontFamily.serif must be defined').toBeDefined();
    expect(Array.isArray(serifFonts), 'theme.extend.fontFamily.serif must be an array').toBe(true);
    const serifStr = serifFonts.join(' ');
    expect(
      serifStr,
      'theme.extend.fontFamily.serif must include EB Garamond'
    ).toMatch(/EB Garamond/);

    const monoFonts = fontFamily.mono;
    expect(monoFonts, 'theme.extend.fontFamily.mono must be defined').toBeDefined();
    expect(Array.isArray(monoFonts), 'theme.extend.fontFamily.mono must be an array').toBe(true);
    const monoStr = monoFonts.join(' ');
    expect(
      monoStr,
      'theme.extend.fontFamily.mono must include IBM Plex Mono'
    ).toMatch(/IBM Plex Mono/);
  });

  it('tailwind config content glob covers svelte files', async () => {
    // Contract: config.content must include a pattern that matches src/**/*.svelte
    const config = await loadConfig();
    const content = config.content as string[];

    expect(content, 'tailwind.config.js must have a "content" array').toBeDefined();
    expect(Array.isArray(content), 'content must be an array').toBe(true);

    const coversSvelte = content.some(
      (pattern) =>
        typeof pattern === 'string' &&
        pattern.includes('src/') &&
        pattern.includes('svelte')
    );
    expect(
      coversSvelte,
      `content array must include a pattern covering src/**/*.svelte, got: ${JSON.stringify(content)}`
    ).toBe(true);
  });
});
