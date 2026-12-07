# 0019: The migration guide

Status: accepted. Date: 2026-12-07.

## Context

People who look at this framework often have a Selenium WebDriver suite in Java. A guide that shows the same
idea in both, side by side, helps them decide whether and how to move. A guide whose samples are never run
goes out of date without anyone noticing, so every Playwright sample must be code that runs.

## Decision

- **Generator: VitePress 1.6.4**, MIT license. Its Markdown can include a file, or one marked region of a
  file, with a `<<<` line, so each sample on a page is taken from a test that runs. It has a built-in local
  search that needs no outside service, a base path for a site in a subfolder, and a light and dark theme.
  The versions and sources compared are in [0017](0017-wave-3-versions-and-sources.md).
  - **Starlight 0.43.2** includes files too, but only through component code in MDX, and its diagrams come
    from community plug-ins.
  - **Docusaurus 3.10.2** has first-party diagrams, but brings React and a heavier build, and its search
    needs an outside service or a plug-in.
- **Diagrams: Mermaid 12.4.1, drawn by our own small renderer.** The VitePress Mermaid plug-in (2.0.17) was
  last released in 2024 and supports Mermaid 10 and 11 only. Our renderer is two short files: at build time,
  `guide/.vitepress/mermaid-fence.ts` turns each `mermaid` code block into a placeholder that keeps the
  diagram's text (escaped, and readable with scripts off); in the browser, `theme/mermaid-diagrams.ts` loads
  Mermaid only on a page with a diagram and draws it, again when the reader switches between light and dark.
  Mermaid runs at its `strict` security level. Every diagram has a title and description for screen readers.
- **Samples**: in `tests/guide/`, one file per concept page, against the local shop the self-tests use. The
  project `guide-samples` runs them in `npm run check`, on every push, and in the container image. They use
  the self-test fixtures, so a request to the public site would be counted, and the expected count is 0.
- **The old side** is Selenium WebDriver in Java, marked "shown, not run". Each sample follows a page of
  Selenium's documentation, linked beside it, and quotes it where it makes a claim.
- **Published** under `guide/` on the project's GitHub Pages site, built by `npm run guide:build` into
  `site/guide`, behind the same secret check as the rest of the site. The landing page links it.
- **Checked before it is published** (`tests/guide-site/`, project `guide-site`): the built guide is served
  by the local shop at its GitHub Pages address, and every page must answer, have one main heading, pass the
  accessibility checker in light and dark mode, and show exactly the code lines of the sample regions it
  includes (`src/guide/snippet-includes.ts`). The sidebar must link every page.

## Accessibility fixes to the default theme

The first run of the checks found three problems in VitePress's default theme, now fixed in the guide's theme:

- The code colors (GitHub's light and dark themes) fell just under the 4.5 to 1 contrast required: 4.23 for
  red keywords in light mode, 3.75 for comments in dark mode. The guide uses the high-contrast versions of
  the same themes.
- The small language label on each code block had a contrast of 2.87 (light) and 3.36 (dark). It now uses the
  theme's secondary text color.
- The search button showed a keyboard hint ("Ctrl K") that was not part of its accessible name. The hint is
  hidden; the shortcut still works.

## Trade-offs

- **A known advisory, for the preview server only.** `npm audit` reports a moderate advisory in the esbuild
  that VitePress 1.6.4 brings with its own Vite 5: a website could send requests to a running development
  server and read the answers. It affects `npm run guide:dev` on a developer's machine, not the built site,
  and VitePress 1.x has no fixed release. Run the development server only while you use it. VitePress 2 will
  be considered when it leaves alpha.
- That esbuild does not know this project's `es2025` target. `guide/tsconfig.json` sets `es2022` for the
  guide's browser code; the build still prints the warning twice while it loads its configuration, which is
  harmless.
- Mermaid's files are large (over 500 kB), but load only on the Diagrams page.
- The guide's text is written by hand. What keeps it honest is that the code shown is the code that runs,
  and each Selenium claim links its source.
