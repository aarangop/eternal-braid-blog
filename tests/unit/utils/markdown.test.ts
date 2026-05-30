/**
 * Markdown utility tests for frontend-backend integration
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Tests markdown rendering to HTML string (one-pass rendering via marked)
 */

import { describe, it, expect } from 'vitest';
import { renderMarkdown, stripFrontMatter } from '$lib/utils/markdown';

describe('stripFrontMatter', () => {
  it('should remove YAML front matter block', () => {
    const markdown = '---\nslug: test\ntitle: Test Post\n---\n\nBody content here.';
    const result = stripFrontMatter(markdown);

    expect(result).not.toContain('slug: test');
    expect(result).not.toContain('---');
    expect(result).toContain('Body content here.');
  });

  it('should leave content unchanged when no front matter', () => {
    const markdown = 'Just a plain paragraph.';
    const result = stripFrontMatter(markdown);

    expect(result).toBe('Just a plain paragraph.');
  });

  it('should handle front matter with list values', () => {
    const markdown = '---\ntags:\n  - dev\n  - test\n---\n\nContent.';
    const result = stripFrontMatter(markdown);

    expect(result).not.toContain('tags:');
    expect(result).toContain('Content.');
  });
});

describe('renderMarkdown', () => {
  it('should render paragraphs separated by double newlines', async () => {
    // Contract: renderMarkdown() - renders markdown to HTML string
    const markdown = 'Para 1\n\nPara 2\n\nPara 3';
    const result = await renderMarkdown(markdown);

    expect(result).toContain('<p>Para 1</p>');
    expect(result).toContain('<p>Para 2</p>');
    expect(result).toContain('<p>Para 3</p>');
  });

  it('should render inline markdown', async () => {
    // Contract: renderMarkdown() - renders each paragraph through marked
    const markdown = 'This is **bold** text';
    const result = await renderMarkdown(markdown);

    expect(result).toContain('<strong>bold</strong>');
  });

  it('should include wrapping p tags in output', async () => {
    // Contract: renderMarkdown() - returns full HTML with <p> tags
    const markdown = 'Simple paragraph';
    const result = await renderMarkdown(markdown);

    expect(result).toContain('<p>');
    expect(result).toContain('Simple paragraph');
  });

  it('should handle empty input', async () => {
    // Contract: renderMarkdown() - handles empty input
    const result = await renderMarkdown('');
    expect(result.trim()).toBe('');
  });

  it('should handle markdown with links', async () => {
    // Contract: renderMarkdown() - GFM mode enabled
    const markdown = 'Check out [this link](https://example.com)';
    const result = await renderMarkdown(markdown);

    expect(result).toContain('<a href="https://example.com">this link</a>');
  });

  it('should handle markdown with emphasis', async () => {
    // Contract: renderMarkdown() - renders markdown formatting
    const markdown = 'This is *italic* and **bold**';
    const result = await renderMarkdown(markdown);

    expect(result).toContain('<em>italic</em>');
    expect(result).toContain('<strong>bold</strong>');
  });

  it('should handle headings without wrapping them in p tags', async () => {
    // Contract: renderMarkdown() - headings rendered correctly as h-tags
    const markdown = '## Section Title\n\nSome content.';
    const result = await renderMarkdown(markdown);

    expect(result).toContain('<h2');
    expect(result).toContain('Section Title');
    expect(result).not.toMatch(/<p>\s*<h2/);
  });

  it('should strip front matter before rendering', async () => {
    // Contract: renderMarkdown() - strips YAML front matter so it does not appear in output
    const markdown = '---\nslug: test\ntitle: My Post\n---\n\nFirst paragraph.';
    const result = await renderMarkdown(markdown);

    expect(result).not.toContain('slug: test');
    expect(result).not.toContain('title: My Post');
    expect(result).toContain('First paragraph.');
  });

  it('should handle complex multi-paragraph markdown', async () => {
    // Contract: Edge case - complex markdown with multiple paragraphs
    const markdown = `First paragraph with **bold**.

Second paragraph with *italic*.

Third paragraph with [link](https://example.com).`;

    const result = await renderMarkdown(markdown);

    expect(result).toContain('<strong>bold</strong>');
    expect(result).toContain('<em>italic</em>');
    expect(result).toContain('<a href');
  });
});
