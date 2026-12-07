import { defineConfig } from 'vitepress';

import { useMermaidFences } from './mermaid-fence';

const repositoryAddress = 'https://github.com/topchiyski/playwright-maistor';

// The migration guide, published under guide/ on the project's GitHub Pages site (docs/decisions/0019).
// `npm run guide:build` writes it to site/guide, beside the reports.
export default defineConfig({
  lang: 'en',
  title: 'From Selenium to Playwright',
  description: 'A tested guide to moving browser tests from Selenium WebDriver in Java to Playwright Test in TypeScript.',
  base: '/playwright-maistor/guide/',
  outDir: '../site/guide',
  cleanUrls: false,
  lastUpdated: false,
  vite: {
    // Mermaid's own files are large, but they load only on a page with a diagram (theme/mermaid-diagrams.ts).
    build: { chunkSizeWarningLimit: 2048 },
  },
  markdown: {
    // The high-contrast versions of VitePress's default code colors: the defaults fall just under the
    // 4.5 to 1 contrast the accessibility checks require (tests/guide-site, docs/decisions/0019).
    theme: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
    config: (markdown) => {
      useMermaidFences(markdown);
    },
  },
  themeConfig: {
    nav: [
      { text: 'Reports', link: 'https://topchiyski.github.io/playwright-maistor/' },
      { text: 'Repository', link: repositoryAddress },
    ],
    sidebar: [
      {
        text: 'Before you start',
        items: [
          { text: 'About this guide', link: '/' },
          { text: 'Should you migrate at all?', link: '/should-you-migrate' },
          { text: 'Strategy', link: '/strategy' },
          { text: 'Steps', link: '/steps' },
          { text: 'Diagrams', link: '/diagrams' },
        ],
      },
      {
        text: 'Concepts, side by side',
        items: [
          { text: 'Locating elements', link: '/concepts/locating-elements' },
          { text: 'Waiting', link: '/concepts/waiting' },
          { text: 'Assertions', link: '/concepts/assertions' },
          { text: 'Setup and teardown', link: '/concepts/setup-and-teardown' },
          { text: 'Page objects', link: '/concepts/page-objects' },
          { text: 'API calls', link: '/concepts/api-calls' },
          { text: 'Running in parallel', link: '/concepts/running-in-parallel' },
          { text: 'Reports', link: '/concepts/reports' },
        ],
      },
    ],
    search: { provider: 'local' },
    socialLinks: [{ icon: 'github', link: repositoryAddress }],
    outline: { level: [2, 3] },
    footer: {
      message: 'MIT License. Every Playwright sample runs on every push; the Selenium samples are shown, not run.',
    },
  },
});
