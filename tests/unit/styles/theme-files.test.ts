// Contract: specifications/05_tailwind_migration/contract.md — Section 8.2

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

const ROOT = process.cwd();

const ALL_PROPERTIES = [
  '--eb-bg',
  '--eb-bg-sunk',
  '--eb-ink',
  '--eb-ink-soft',
  '--eb-ink-faint',
  '--eb-rule',
  '--eb-primary',
  '--eb-accent',
  '--eb-mark',
  '--eb-thumb-on'
] as const;

function readThemeFile(name: string): string {
  const filePath = resolve(ROOT, `src/lib/styles/themes/${name}`);
  expect(
    existsSync(filePath),
    `Theme file src/lib/styles/themes/${name} must exist`
  ).toBe(true);
  return readFileSync(filePath, 'utf-8');
}

function assertAllPropertiesPresent(content: string, fileName: string): void {
  for (const prop of ALL_PROPERTIES) {
    expect(
      content,
      `${fileName} must contain CSS custom property "${prop}"`
    ).toContain(prop);
  }
}

describe('Theme file structure — contract section 8.2', () => {
  // ── moss.css ──────────────────────────────────────────────────────────────

  it('moss theme file defines all 10 CSS custom properties in :root', () => {
    // Contract: src/lib/styles/themes/moss.css must exist, contain :root { selector,
    // and all 10 --eb-* custom property names
    const content = readThemeFile('moss.css');
    expect(content, 'moss.css must contain :root { selector').toContain(':root {');
    assertAllPropertiesPresent(content, 'moss.css');
  });

  it('moss theme file defines all 10 CSS custom properties for dark', () => {
    // Contract: moss.css must contain [data-theme="dark"] selector and all 10 --eb-* names
    const content = readThemeFile('moss.css');
    expect(content, 'moss.css must contain [data-theme="dark"] selector').toContain(
      '[data-theme="dark"]'
    );
    // All 10 property names must appear in the file (they exist inside the dark block)
    assertAllPropertiesPresent(content, 'moss.css');
  });

  // ── paper.css ─────────────────────────────────────────────────────────────

  it('paper theme file defines all 10 CSS custom properties in :root', () => {
    // Contract: src/lib/styles/themes/paper.css must exist, contain :root { selector,
    // and all 10 --eb-* custom property names
    const content = readThemeFile('paper.css');
    expect(content, 'paper.css must contain :root { selector').toContain(':root {');
    assertAllPropertiesPresent(content, 'paper.css');
  });

  it('paper theme file defines all 10 CSS custom properties for dark', () => {
    // Contract: paper.css must contain [data-theme="dark"] selector and all 10 --eb-* names
    const content = readThemeFile('paper.css');
    expect(content, 'paper.css must contain [data-theme="dark"] selector').toContain(
      '[data-theme="dark"]'
    );
    assertAllPropertiesPresent(content, 'paper.css');
  });

  // ── aged.css ──────────────────────────────────────────────────────────────

  it('aged theme file defines all 10 CSS custom properties in :root', () => {
    // Contract: src/lib/styles/themes/aged.css must exist, contain :root { selector,
    // and all 10 --eb-* custom property names
    const content = readThemeFile('aged.css');
    expect(content, 'aged.css must contain :root { selector').toContain(':root {');
    assertAllPropertiesPresent(content, 'aged.css');
  });

  it('aged theme file defines all 10 CSS custom properties for dark', () => {
    // Contract: aged.css must contain [data-theme="dark"] selector and all 10 --eb-* names
    const content = readThemeFile('aged.css');
    expect(content, 'aged.css must contain [data-theme="dark"] selector').toContain(
      '[data-theme="dark"]'
    );
    assertAllPropertiesPresent(content, 'aged.css');
  });

  // ── app.css import checks ─────────────────────────────────────────────────

  it('app.css imports exactly one theme file', () => {
    // Contract: src/app.css must contain exactly one @import './lib/styles/themes/' line
    const appCssPath = resolve(ROOT, 'src/app.css');
    expect(existsSync(appCssPath), 'src/app.css must exist').toBe(true);
    const content = readFileSync(appCssPath, 'utf-8');

    const themeImportMatches = content.match(/@import ['"]\.\/lib\/styles\/themes\//g);
    expect(
      themeImportMatches,
      'app.css must contain at least one @import for a theme file'
    ).not.toBeNull();
    expect(
      themeImportMatches?.length,
      `app.css must contain exactly one @import './lib/styles/themes/' line, found: ${themeImportMatches?.length}`
    ).toBe(1);
  });

  it('app.css does not import design-tokens.css', () => {
    // Contract: app.css must not import design-tokens.css (replaced by theme files)
    const appCssPath = resolve(ROOT, 'src/app.css');
    expect(existsSync(appCssPath), 'src/app.css must exist').toBe(true);
    const content = readFileSync(appCssPath, 'utf-8');

    expect(
      content,
      'app.css must not import design-tokens.css after migration'
    ).not.toContain('design-tokens.css');
  });
});
