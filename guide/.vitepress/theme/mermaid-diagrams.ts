/**
 * Draws the guide's diagrams in the browser from the text the build kept (see ../mermaid-fence.ts).
 * Mermaid is loaded only on a page that has a diagram. A diagram is drawn again when the reader switches
 * between light and dark, so its colors always match the page.
 */

let diagramsDrawn = 0;

function currentTheme(): 'dark' | 'default' {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'default';
}

export async function drawDiagrams(): Promise<void> {
  const theme = currentTheme();
  const placeholders = [...document.querySelectorAll<HTMLElement>('.mermaid-diagram')].filter(
    (placeholder) => placeholder.dataset['drawnTheme'] !== theme,
  );
  if (placeholders.length === 0) {
    return;
  }
  const { default: mermaid } = await import('mermaid');
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme });
  for (const placeholder of placeholders) {
    diagramsDrawn += 1;
    const { svg } = await mermaid.render(`mermaid-diagram-${String(diagramsDrawn)}`, placeholder.dataset['diagramText'] ?? '');
    placeholder.innerHTML = svg;
    placeholder.dataset['drawnTheme'] = theme;
  }
}
