import { describe, expect, test } from 'vitest';

import { escapeHtml, renderDiagramPlaceholder } from '../../guide/.vitepress/mermaid-fence';

describe('the guide diagram placeholder', () => {
  test('keeps the diagram text, escaped, for the browser and for readers without scripts', () => {
    const diagramText = 'flowchart LR\n  a["<b>&"] --> b{\'yes\'}\n';
    const escapedText = 'flowchart LR\n  a[&quot;&lt;b&gt;&amp;&quot;] --&gt; b{&#39;yes&#39;}\n';
    expect(renderDiagramPlaceholder(diagramText)).toBe(
      `<div class="mermaid-diagram" v-pre data-diagram-text="${escapedText}"><pre class="mermaid-diagram-text">${escapedText}</pre></div>\n`,
    );
  });

  test('escapes every character that could end an attribute or open a tag', () => {
    expect(escapeHtml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&#39;');
    expect(escapeHtml('plain text')).toBe('plain text');
  });
});
