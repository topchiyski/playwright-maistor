import { escapeHtml, formatDuration, formatPercent, formatUtcTime } from './report-page';
import type { RunStatistics } from './run-statistics';

/**
 * The front page of the published site: Playwright's standard report and the custom report side by
 * side, the mutation report when the run produced one, and the migration guide (docs/decisions/0019). Numbers carry `data-metric` names, like the
 * custom report's, so the same check can compare them.
 */

export interface LandingPageInput {
  readonly statistics: RunStatistics;
  /** The mutation score in percent, or undefined when this run made no mutation report. */
  readonly mutationScorePercent: number | undefined;
  readonly repositoryAddress: string;
  readonly themeStyles: string;
  /** True when the site build left the traces out to stay under GitHub Pages' size limit (site-size.ts). */
  readonly tracesLeftOut?: boolean;
}

export function renderLandingPage(input: LandingPageInput): string {
  const { statistics, mutationScorePercent, repositoryAddress } = input;
  const passRate = formatPercent(statistics.totals.passRatePercent);
  const tracesNotice =
    input.tracesLeftOut === true
      ? `<p class="card notice small" role="note">This run's traces were too big to publish, so the report's trace links open nothing. The traces are in the run's download on <a href="${escapeHtml(repositoryAddress)}/actions/workflows/nightly.yml">GitHub Actions</a>, kept for 7 days.</p>`
      : '';
  const mutationCard =
    mutationScorePercent === undefined
      ? `<article class="card landing-card">
      <h2>Mutation report</h2>
      <p class="quiet">This run made no mutation report.</p>
    </article>`
      : `<article class="card landing-card">
      <h2>Mutation report</h2>
      <p class="quiet">How many deliberate bugs, planted in the framework's own code, its unit tests caught.</p>
      <div class="score" data-metric="mutation.score">${escapeHtml(formatPercent(mutationScorePercent))}</div>
      <a class="open" href="mutation/">Open the mutation report</a>
    </article>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,">
<title>Test reports: playwright-maistor</title>
<style>
${input.themeStyles}
</style>
</head>
<body>
<a class="skip-link" href="#main">Skip to the reports</a>
<div class="page">
<header class="masthead">
  <div>
    <h1>playwright-maistor test reports</h1>
    <p class="subtitle">The latest run: ${escapeHtml(formatUtcTime(statistics.startTime))}</p>
  </div>
  <nav class="links" aria-label="Project"><a href="${escapeHtml(repositoryAddress)}">Repository</a></nav>
</header>
<main id="main">
  <div class="landing-grid">
    <article class="card landing-card">
      <h2>Playwright's standard report</h2>
      <p class="quiet">Every test with its steps, errors, screenshots and traces. Start here to see why one test failed.</p>
      ${tracesNotice}
      <a class="open" href="standard/">Open the standard report</a>
    </article>
    <article class="card landing-card">
      <h2>Run report</h2>
      <p class="quiet">The view across all tests and across nights: pass rate, flaky tests, where the time went, trends, and insights from named rules.</p>
      <div class="score" data-metric="totals.passRate">${escapeHtml(passRate)}</div>
      <p class="quiet small"><span data-metric="totals.tests">${String(statistics.totals.tests)}</span> tests in <span data-metric="run.duration">${escapeHtml(formatDuration(statistics.runDurationMilliseconds))}</span></p>
      <a class="open" href="custom/">Open the run report</a>
    </article>
    ${mutationCard}
    <article class="card landing-card">
      <h2>Migration guide</h2>
      <p class="quiet">From Selenium WebDriver in Java to Playwright Test in TypeScript, side by side. Every Playwright sample in it runs on every push.</p>
      <a class="open" href="guide/">Open the migration guide</a>
    </article>
  </div>
</main>
</div>
</body>
</html>
`;
}
