/**
 * Diagrams in the guide are written as ```mermaid code blocks. At build time this turns each one into a
 * placeholder that keeps the diagram's text, readable as it is when scripts are off. In the browser,
 * theme/mermaid-diagrams.ts draws the diagram from that text with Mermaid (docs/decisions/0019).
 */
import type { MarkdownOptions } from 'vitepress';

type MarkdownRenderer = Parameters<NonNullable<MarkdownOptions['config']>>[0];

const htmlEntities: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(text: string): string {
  return text.replaceAll(/[&<>"']/g, (character) => htmlEntities[character] ?? character);
}

/** The placeholder for one diagram. `v-pre` keeps Vue from reading braces in the diagram as its own. */
export function renderDiagramPlaceholder(diagramText: string): string {
  const escapedText = escapeHtml(diagramText);
  return `<div class="mermaid-diagram" v-pre data-diagram-text="${escapedText}"><pre class="mermaid-diagram-text">${escapedText}</pre></div>\n`;
}

/** Makes every ```mermaid block a diagram placeholder; every other code block is left to VitePress. */
export function useMermaidFences(markdown: MarkdownRenderer): void {
  const defaultFence = markdown.renderer.rules.fence;
  markdown.renderer.rules.fence = (tokens, index, options, environment, renderer) => {
    const token = tokens[index];
    if (token?.info.trim() === 'mermaid') {
      return renderDiagramPlaceholder(token.content);
    }
    return defaultFence === undefined ? renderer.renderToken(tokens, index, options) : defaultFence(tokens, index, options, environment, renderer);
  };
}
