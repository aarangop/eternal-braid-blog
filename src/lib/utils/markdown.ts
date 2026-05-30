/**
 * Markdown rendering utilities
 * Contract: specifications/04_frontend_backend_integration/contract.md
 */

import { marked } from 'marked';

/**
 * Strip YAML front matter from markdown content.
 * Front matter is a block delimited by `---` at the very start of the file.
 *
 * @param markdown - Raw markdown content (may include front matter)
 * @returns Markdown with front matter removed
 */
export function stripFrontMatter(markdown: string): string {
  return markdown.replace(/^---\n[\s\S]*?\n---\n?/, '').trimStart();
}

/**
 * Render markdown to an HTML string.
 * Strips YAML front matter before rendering so it never appears in output.
 *
 * @param markdown - Raw markdown content (may include front matter)
 * @returns Rendered HTML string
 */
export async function renderMarkdown(markdown: string): Promise<string> {
  const content = stripFrontMatter(markdown);

  const html = await marked.parse(content, {
    gfm: true,
    breaks: false
  });

  return html;
}
