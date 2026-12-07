import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test } from '../../src/fixtures/self-test-fixtures';
import { findSnippetIncludes, shownCodeLines } from '../../src/guide/snippet-includes';

// The built migration guide (npm run guide:build), served by the local shop at its GitHub Pages address.
// Every page answers, passes the accessibility checker in light and dark, and shows exactly the sample code
// that ran in tests/guide. See docs/decisions/0019.

const guideSourceFolder = 'guide';
const builtGuideFolder = path.join('site', 'guide');
const guideAddress = '/playwright-maistor/guide/';

if (!existsSync(path.join(builtGuideFolder, 'index.html'))) {
  throw new Error('The guide is not built. Run npm run guide:build first.');
}

/** Each page's Markdown file, relative to guide/, as VitePress turns it into an address. */
const markdownPages = readdirSync(guideSourceFolder, { recursive: true, encoding: 'utf8' })
  .map((filePath) => filePath.replaceAll('\\', '/'))
  .filter((filePath) => filePath.endsWith('.md') && !filePath.startsWith('.vitepress/'))
  .toSorted();

const addressOf = (markdownPage: string): string => `${guideAddress}${markdownPage.replace(/\.md$/, '.html')}`;

async function accessibilityViolations(page: Page): Promise<string[]> {
  const axeResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  // Each violation with up to three of its elements and what was found, so a failure says where to look.
  return axeResults.violations.map((violation) => {
    const failingElementsText = violation.nodes
      .slice(0, 3)
      .map((node) => `${node.target.join(' ')}: ${node.any[0]?.message ?? node.failureSummary ?? ''}`)
      .join(' | ');
    return `${violation.id}: ${violation.help} (${String(violation.nodes.length)}) ${failingElementsText}`;
  });
}

test('the guide has its 13 pages, and the sidebar links every one', async ({ page }) => {
  expect(markdownPages).toHaveLength(13);
  await page.goto(guideAddress);
  const sidebarAddresses = await page.locator('.VPSidebar a').evaluateAll((links) => links.map((link) => new URL((link as HTMLAnchorElement).href).pathname));
  const expectedAddresses = markdownPages.map((markdownPage) => addressOf(markdownPage).replace(/index\.html$/, ''));
  expect(sidebarAddresses.map((address) => address.replace(/index\.html$/, '')).toSorted()).toEqual(expectedAddresses.toSorted());
});

for (const markdownPage of markdownPages) {
  test.describe(`the guide page ${markdownPage}`, () => {
    test('loads with status 200 and has one main heading', async ({ page }) => {
      const response = await page.goto(addressOf(markdownPage));
      expect(response?.status()).toBe(200);
      await expect(page.locator('.vp-doc h1')).toHaveCount(1);
    });

    for (const colorScheme of ['light', 'dark'] as const) {
      test(`passes the accessibility checker in ${colorScheme} mode`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto(addressOf(markdownPage));
        await expect(page.locator('html')).toHaveClass(colorScheme === 'dark' ? /\bdark\b/ : /^(?!.*\bdark\b)/);
        expect(await accessibilityViolations(page)).toEqual([]);
      });
    }

    const snippetIncludes = findSnippetIncludes(readFileSync(path.join(guideSourceFolder, markdownPage), 'utf8'));
    if (snippetIncludes.length > 0) {
      test('shows exactly the sample code that ran', async ({ page }) => {
        await page.goto(addressOf(markdownPage));
        const shownCode = (await page.locator('.vp-doc div[class*="language-"] pre code').allInnerTexts()).join('\n');
        const shownLines = new Set(shownCode.split('\n').map((line) => line.trim()));
        for (const snippetInclude of snippetIncludes) {
          const sourcePath = path.join(guideSourceFolder, path.dirname(markdownPage), snippetInclude.filePath);
          for (const codeLine of shownCodeLines(readFileSync(sourcePath, 'utf8'), snippetInclude.regionName)) {
            expect(shownLines, `${snippetInclude.filePath}#${snippetInclude.regionName ?? ''}`).toContain(codeLine);
          }
        }
      });
    }
  });
}

test('the diagrams are drawn, named for screen readers, and drawn again in dark mode', async ({ page }) => {
  await page.goto(`${guideAddress}diagrams.html`);
  const diagrams = page.locator('.mermaid-diagram svg');
  await expect(diagrams).toHaveCount(3);
  await expect(page.locator('.mermaid-diagram svg title')).toHaveText([
    'How a test reaches the browser',
    'Where the waiting happens',
    'Moving one user flow',
  ]);
  await expect(page.locator('.mermaid-diagram[data-drawn-theme="default"]')).toHaveCount(3);

  await page.getByRole('switch', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('.mermaid-diagram[data-drawn-theme="dark"]')).toHaveCount(3);
  await expect(diagrams).toHaveCount(3);
});
