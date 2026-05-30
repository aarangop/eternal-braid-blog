// Contract: specifications/05_tailwind_migration/contract.md — Section 8.3

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

const ROOT = process.cwd();

// Matches Svelte's style: directive syntax: style:some-prop=
// e.g. style:color=, style:font-size=, style:margin-top=
// Does NOT match <style> tag openings or CSS property names inside style blocks.
const STYLE_BINDING_REGEX = /style:[a-z-]+=/g;

function readComponent(relativePath: string): string {
  const filePath = resolve(ROOT, relativePath);
  expect(
    existsSync(filePath),
    `Component file ${relativePath} must exist`
  ).toBe(true);
  return readFileSync(filePath, 'utf-8');
}

function assertNoStyleBindings(content: string, filePath: string): void {
  const matches = content.match(STYLE_BINDING_REGEX);
  expect(
    matches,
    `${filePath} must have zero style: bindings after migration, found: ${JSON.stringify(matches)}`
  ).toBeNull();
}

describe('Component migration — no style: bindings — contract section 8.3', () => {
  it('PostCard.svelte contains no style: bindings', () => {
    // Contract: src/lib/components/post/PostCard.svelte must have zero style: bindings
    // after Tailwind migration (contract section 4.6)
    const content = readComponent('src/lib/components/post/PostCard.svelte');
    assertNoStyleBindings(content, 'src/lib/components/post/PostCard.svelte');
  });

  it('+page.svelte contains no style: bindings', () => {
    // Contract: src/routes/+page.svelte must have zero style: bindings
    // after Tailwind migration (contract section 4.1)
    const content = readComponent('src/routes/+page.svelte');
    assertNoStyleBindings(content, 'src/routes/+page.svelte');
  });

  it('blog/[slug]/+page.svelte contains no style: bindings', () => {
    // Contract: src/routes/blog/[slug]/+page.svelte must have zero style: bindings
    // after Tailwind migration (contract section 4.2)
    const content = readComponent('src/routes/blog/[slug]/+page.svelte');
    assertNoStyleBindings(content, 'src/routes/blog/[slug]/+page.svelte');
  });

  it('Sidebar.svelte contains no style: bindings', () => {
    // Contract: src/lib/components/layout/Sidebar.svelte must have zero style: bindings
    // after Tailwind migration (contract section 4.3)
    const content = readComponent('src/lib/components/layout/Sidebar.svelte');
    assertNoStyleBindings(content, 'src/lib/components/layout/Sidebar.svelte');
  });

  it('PostHeader.svelte contains no style: bindings', () => {
    // Contract: src/lib/components/layout/PostHeader.svelte must have zero style: bindings
    // after Tailwind migration (contract section 4.4)
    const content = readComponent('src/lib/components/layout/PostHeader.svelte');
    assertNoStyleBindings(content, 'src/lib/components/layout/PostHeader.svelte');
  });

  it('PostFooter.svelte contains no style: bindings', () => {
    // Contract: src/lib/components/layout/PostFooter.svelte must have zero style: bindings
    // after Tailwind migration (contract section 4.5)
    const content = readComponent('src/lib/components/layout/PostFooter.svelte');
    assertNoStyleBindings(content, 'src/lib/components/layout/PostFooter.svelte');
  });

  it('PostListItem.svelte contains no style: bindings', () => {
    // Contract: src/lib/components/post/PostListItem.svelte must have zero style: bindings
    // after Tailwind migration (contract section 4.7)
    // Note: contract section 8.3 mistakenly lists the path as layout/PostListItem.svelte
    // but section 4.7 and the actual file are at post/PostListItem.svelte
    const content = readComponent('src/lib/components/post/PostListItem.svelte');
    assertNoStyleBindings(content, 'src/lib/components/post/PostListItem.svelte');
  });

  it('PostContent.svelte contains no style: bindings', () => {
    // Contract: src/lib/components/post/PostContent.svelte must have zero style: bindings
    // after Tailwind migration (contract section 4.8)
    const content = readComponent('src/lib/components/post/PostContent.svelte');
    assertNoStyleBindings(content, 'src/lib/components/post/PostContent.svelte');
  });
});
