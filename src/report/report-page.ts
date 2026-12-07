import { insightRules, type Finding } from './insight-rules';
import type { RunTrigger, TrendPoint, Trends } from './run-history';
import type { NamedCounts, RunStatistics, StatusCounts } from './run-statistics';

/**
 * Renders the custom report as one HTML page with no scripts and no outside requests. Every number on
 * the page comes from `reportMetrics` and sits in an element with a `data-metric` name, so a script can
 * compare the published page with a fresh computation from the run's result files.
 */

export interface ReportPageInput {
  readonly statistics: RunStatistics;
  readonly trends: Trends;
  readonly findings: readonly Finding[];
  readonly historyNotice: string | undefined;
  readonly trigger: RunTrigger;
  readonly commit: string;
  readonly repositoryAddress: string;
  readonly themeStyles: string;
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatDuration(milliseconds: number | undefined): string {
  if (milliseconds === undefined) {
    return 'not measured';
  }
  if (milliseconds < 60_000) {
    return `${(milliseconds / 1000).toFixed(1)} s`;
  }
  const totalSeconds = Math.round(milliseconds / 1000);
  return `${String(Math.floor(totalSeconds / 60))} min ${String(totalSeconds % 60).padStart(2, '0')} s`;
}

export function formatPercent(percent: number | undefined): string {
  return percent === undefined ? 'not measured' : `${percent.toFixed(1)}%`;
}

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "6 Dec 2026, 03:17 UTC": the same on every machine, whatever its time zone or language. */
export function formatUtcTime(isoTime: string): string {
  const time = new Date(isoTime);
  if (Number.isNaN(time.getTime())) {
    return isoTime;
  }
  const hours = String(time.getUTCHours()).padStart(2, '0');
  const minutes = String(time.getUTCMinutes()).padStart(2, '0');
  return `${String(time.getUTCDate())} ${monthNames[time.getUTCMonth()] ?? ''} ${String(time.getUTCFullYear())}, ${hours}:${minutes} UTC`;
}

function addCounts(metrics: Record<string, string>, prefix: string, counts: StatusCounts): void {
  metrics[`${prefix}.tests`] = String(counts.tests);
  metrics[`${prefix}.passed`] = String(counts.passed);
  metrics[`${prefix}.failed`] = String(counts.failed);
  metrics[`${prefix}.flaky`] = String(counts.flaky);
  metrics[`${prefix}.skipped`] = String(counts.skipped);
  metrics[`${prefix}.passRate`] = formatPercent(counts.passRatePercent);
}

/** Every number the page shows, by name, formatted as the page shows it. */
export function reportMetrics(statistics: RunStatistics, trends: Trends): Readonly<Record<string, string>> {
  const metrics: Record<string, string> = {};
  addCounts(metrics, 'totals', statistics.totals);
  metrics['run.duration'] = formatDuration(statistics.runDurationMilliseconds);
  metrics['durations.testTime'] = formatDuration(statistics.durations.testTimeMilliseconds);
  metrics['durations.median'] = formatDuration(statistics.durations.medianMilliseconds);
  metrics['durations.percentile95'] = formatDuration(statistics.durations.percentile95Milliseconds);
  metrics['retries.testsRetried'] = String(statistics.retries.testsRetried);
  metrics['retries.retryAttempts'] = String(statistics.retries.retryAttempts);
  metrics['retries.retryCost'] = formatDuration(statistics.retries.retryCostMilliseconds);
  metrics['flaky.count'] = String(statistics.flakyTests.length);
  metrics['failureGroups.count'] = String(statistics.failureGroups.length);
  metrics['trends.nightlyRuns'] = String(trends.nightlyRuns);
  for (const browser of statistics.byBrowser) {
    addCounts(metrics, `browser.${browser.name}`, browser);
  }
  for (const project of statistics.byProject) {
    addCounts(metrics, `project.${project.name}`, project);
  }
  for (const tag of statistics.byTag) {
    addCounts(metrics, `tag.${tag.name}`, tag);
  }
  statistics.durations.slowest.forEach((slowTest, index) => {
    metrics[`slowest.${String(index + 1)}.duration`] = formatDuration(slowTest.durationMilliseconds);
  });
  statistics.failureGroups.forEach((group, index) => {
    metrics[`failureGroup.${String(index + 1)}.tests`] = String(group.tests.length);
  });
  return metrics;
}

/** One number on the page, tied to its metric name. */
function renderMetric(metrics: Readonly<Record<string, string>>, name: string): string {
  const value = metrics[name];
  if (value === undefined) {
    throw new Error(`The page asked for an unknown metric: ${name}.`);
  }
  return `<span data-metric="${escapeHtml(name)}">${escapeHtml(value)}</span>`;
}

function renderStatusBar(totals: StatusCounts): string {
  if (totals.tests === 0) {
    return '<div class="status-bar" role="img" aria-label="No tests in this run"></div>';
  }
  const share = (count: number): string => `${((count / totals.tests) * 100).toFixed(2)}%`;
  const label = `${String(totals.passed)} passed, ${String(totals.flaky)} flaky, ${String(totals.failed)} failed, ${String(totals.skipped)} skipped`;
  const parts = (['passed', 'flaky', 'failed', 'skipped'] as const)
    .filter((status) => totals[status] > 0)
    .map((status) => `<span class="${status}" style="width:${share(totals[status])}"></span>`)
    .join('');
  return `<div class="status-bar" role="img" aria-label="${escapeHtml(label)}">${parts}</div>`;
}

function renderHeadline(statistics: RunStatistics, metrics: Readonly<Record<string, string>>): string {
  const tile = (status: string, label: string, metric: string): string =>
    `<div class="tile ${status}"><div class="number">${renderMetric(metrics, metric)}</div><div class="quiet small">${label}</div></div>`;
  return `<section aria-labelledby="headline-title">
  <h2 id="headline-title">This run at a glance</h2>
  <div class="headline">
    <div class="card pass-rate">
      <div class="quiet small">Pass rate, first attempt or retry</div>
      <div class="number">${renderMetric(metrics, 'totals.passRate')}</div>
      <div class="quiet small">of the tests that ran; skipped tests are left out</div>
    </div>
    <div class="card">
      <div class="tiles">
        ${tile('', 'tests', 'totals.tests')}
        ${tile('passed', 'passed first time', 'totals.passed')}
        ${tile('flaky', 'passed on a retry', 'totals.flaky')}
        ${tile('failed', 'failed', 'totals.failed')}
        ${tile('skipped', 'skipped', 'totals.skipped')}
        ${tile('', 'run time', 'run.duration')}
      </div>
      ${renderStatusBar(statistics.totals)}
    </div>
  </div>
</section>`;
}

function renderFindings(findings: readonly Finding[]): string {
  const cards = findings
    .map((finding) => {
      const evidence = Object.entries(finding.evidence)
        .map(([name, value]) => `<li>${escapeHtml(name)}: ${escapeHtml(value)}</li>`)
        .join('');
      return `<article class="card finding ${finding.kind}">
      <span class="kind">${finding.kind}</span>
      <p>${escapeHtml(finding.text)}</p>
      <ul class="evidence" aria-label="The numbers behind it">${evidence}</ul>
      <div class="rule-name">Rule: <code>${escapeHtml(finding.rule)}</code></div>
    </article>`;
    })
    .join('\n');
  const body = findings.length === 0 ? '<p class="quiet">No rule fired for this run.</p>' : `<div class="findings">${cards}</div>`;
  return `<section aria-labelledby="findings-title">
  <h2 id="findings-title">Insights, takeaways and ideas</h2>
  <p class="quiet small">Each comes from a named rule over this run's numbers and shows the numbers it rests on. The rules are listed at the end of the page.</p>
  ${body}
</section>`;
}

function sparkline(points: readonly TrendPoint[], valueOf: (point: TrendPoint) => number | undefined, label: string): string {
  const values = points.map((point) => valueOf(point));
  const known = values.filter((value): value is number => value !== undefined);
  const width = 300;
  const height = 80;
  const lowest = Math.min(...known);
  const highest = Math.max(...known);
  const span = highest - lowest || 1;
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  const coordinates = values
    .map((value, index) => (value === undefined ? undefined : `${(index * step).toFixed(1)},${(height - 8 - ((value - lowest) / span) * (height - 16)).toFixed(1)}`))
    .filter((coordinate): coordinate is string => coordinate !== undefined);
  const dots = coordinates.map((coordinate) => {
    const [horizontal, vertical] = coordinate.split(',');
    return `<circle class="dot" cx="${horizontal ?? '0'}" cy="${vertical ?? '0'}" r="3"></circle>`;
  });
  return `<svg viewBox="-4 0 ${String(width + 8)} ${String(height)}" role="img" aria-label="${escapeHtml(label)}" preserveAspectRatio="none">
      <line class="baseline" x1="0" y1="${String(height - 4)}" x2="${String(width)}" y2="${String(height - 4)}"></line>
      <polyline class="line" points="${coordinates.join(' ')}"></polyline>${dots.join('')}
    </svg>`;
}

function renderTrends(trends: Trends, metrics: Readonly<Record<string, string>>): string {
  // The run count is said once, through its metric; below seven runs it is stressed as a caution.
  const nightlyRunCountHtml = renderMetric(metrics, 'trends.nightlyRuns');
  const runCountSentence =
    trends.caution === undefined
      ? `Nightly runs only: ${nightlyRunCountHtml} so far.`
      : `Nightly runs only, <strong>based on ${nightlyRunCountHtml} ${trends.nightlyRuns === 1 ? 'run' : 'runs'} so far</strong>.`;
  const introductionParagraph = `<p class="quiet small">${runCountSentence} Runs started by hand are kept in the history but left out of the trends.</p>`;
  if (!trends.canDraw) {
    return `<section aria-labelledby="trends-title">
  <h2 id="trends-title">Trends across nightly runs</h2>
  ${introductionParagraph}
  <div class="card"><p>A trend needs at least two nightly runs. It appears here after the next one.</p></div>
</section>`;
  }
  const first = trends.points[0]?.startTime ?? '';
  const last = trends.points.at(-1)?.startTime ?? '';
  const range = `${formatUtcTime(first)} to ${formatUtcTime(last)}`;
  const chart = (title: string, valueOf: (point: TrendPoint) => number | undefined, latest: string): string => `<div class="card trend">
      <h3>${title}</h3>
      ${sparkline(trends.points, valueOf, `${title}, ${String(trends.points.length)} nightly runs, ${range}`)}
      <div class="quiet small">Latest: ${escapeHtml(latest)}</div>
    </div>`;
  const latestPoint = trends.points.at(-1);
  return `<section aria-labelledby="trends-title">
  <h2 id="trends-title">Trends across nightly runs</h2>
  ${introductionParagraph}
  <div class="trends">
    ${chart('Pass rate', (point) => point.passRatePercent, formatPercent(latestPoint?.passRatePercent))}
    ${chart('Run time', (point) => point.runDurationMilliseconds, formatDuration(latestPoint?.runDurationMilliseconds))}
    ${chart('Flaky tests', (point) => point.flaky, String(latestPoint?.flaky ?? 0))}
  </div>
  <p class="quiet small">${escapeHtml(range)}</p>
</section>`;
}

function renderCountsTable(caption: string, prefix: string, rows: readonly NamedCounts[], metrics: Readonly<Record<string, string>>): string {
  const body = rows
    .map((row) => {
      const cell = (field: string): string => `<td class="number">${renderMetric(metrics, `${prefix}.${row.name}.${field}`)}</td>`;
      return `<tr><th scope="row">${escapeHtml(row.name)}</th>${cell('tests')}${cell('passed')}${cell('flaky')}${cell('failed')}${cell('skipped')}${cell('passRate')}</tr>`;
    })
    .join('');
  return `<div class="card"><table>
    <caption>${caption}</caption>
    <thead><tr><th scope="col">Name</th><th scope="col" class="number">Tests</th><th scope="col" class="number">Passed</th><th scope="col" class="number">Flaky</th><th scope="col" class="number">Failed</th><th scope="col" class="number">Skipped</th><th scope="col" class="number">Pass rate</th></tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}

function renderBreakdowns(statistics: RunStatistics, metrics: Readonly<Record<string, string>>): string {
  return `<section aria-labelledby="breakdowns-title">
  <h2 id="breakdowns-title">By browser, project and tag</h2>
  <p class="quiet small">A test is counted once per project it ran in, so one test in three browsers counts three times. A test with two tags counts under both.</p>
  <div class="breakdowns">
    ${renderCountsTable('By browser', 'browser', statistics.byBrowser, metrics)}
    ${renderCountsTable('By project', 'project', statistics.byProject, metrics)}
  </div>
  <div style="margin-top:1rem">${renderCountsTable('By tag', 'tag', statistics.byTag, metrics)}</div>
</section>`;
}

function renderTime(statistics: RunStatistics, metrics: Readonly<Record<string, string>>): string {
  const longest = statistics.durations.slowest[0]?.durationMilliseconds ?? 0;
  const bars = statistics.durations.slowest
    .map((slowTest, index) => {
      const width = longest === 0 ? 0 : (slowTest.durationMilliseconds / longest) * 100;
      return `<div class="bar-row">
      <div><div class="small">${escapeHtml(slowTest.title)} <span class="quiet">(${escapeHtml(slowTest.projectName)})</span></div>
      <div class="bar-track" aria-hidden="true"><div class="bar-fill" style="width:${width.toFixed(1)}%"></div></div></div>
      <div class="number small">${renderMetric(metrics, `slowest.${String(index + 1)}.duration`)}</div>
    </div>`;
    })
    .join('');
  return `<section aria-labelledby="time-title">
  <h2 id="time-title">Where the time went</h2>
  <div class="breakdowns">
    <div class="card">
      <h3>Slowest tests</h3>
      ${bars === '' ? '<p class="quiet">No test ran.</p>' : bars}
    </div>
    <div class="card">
      <h3>Durations and retries</h3>
      <table>
        <tbody>
          <tr><th scope="row">Test time, all tests added up</th><td class="number">${renderMetric(metrics, 'durations.testTime')}</td></tr>
          <tr><th scope="row">Median test</th><td class="number">${renderMetric(metrics, 'durations.median')}</td></tr>
          <tr><th scope="row">95th percentile</th><td class="number">${renderMetric(metrics, 'durations.percentile95')}</td></tr>
          <tr><th scope="row">Tests retried</th><td class="number">${renderMetric(metrics, 'retries.testsRetried')}</td></tr>
          <tr><th scope="row">Retry attempts</th><td class="number">${renderMetric(metrics, 'retries.retryAttempts')}</td></tr>
          <tr><th scope="row">Time spent on attempts that were retried</th><td class="number">${renderMetric(metrics, 'retries.retryCost')}</td></tr>
        </tbody>
      </table>
      <p class="quiet small">A test's time includes all its attempts. The 95th percentile uses the nearest rank.</p>
    </div>
  </div>
</section>`;
}

function renderProblems(statistics: RunStatistics, metrics: Readonly<Record<string, string>>): string {
  const groups = statistics.failureGroups
    .map((group, index) => {
      const tests = group.tests.map((test) => `<li>${escapeHtml(test.title)} <span class="quiet">(${escapeHtml(test.projectName)})</span></li>`).join('');
      return `<details>
      <summary>${renderMetric(metrics, `failureGroup.${String(index + 1)}.tests`)} failed with: <code>${escapeHtml(group.example)}</code></summary>
      <ul>${tests}</ul>
    </details>`;
    })
    .join('');
  const flaky = statistics.flakyTests
    .map((test) => `<li>${escapeHtml(test.title)} <span class="quiet">(${escapeHtml(test.projectName)}, ${String(test.attempts)} attempts)</span></li>`)
    .join('');
  return `<section aria-labelledby="problems-title">
  <h2 id="problems-title">Failures and flaky tests</h2>
  <div class="breakdowns">
    <div class="card">
      <h3>Failure groups: ${renderMetric(metrics, 'failureGroups.count')}</h3>
      <p class="quiet small">Failures whose first error line differs only in numbers share a group.</p>
      ${groups === '' ? '<p>No test failed.</p>' : groups}
    </div>
    <div class="card">
      <h3>Passed only on a retry: ${renderMetric(metrics, 'flaky.count')}</h3>
      ${flaky === '' ? '<p>No flaky test in this run.</p>' : `<ul>${flaky}</ul>`}
    </div>
  </div>
</section>`;
}

function renderRules(): string {
  const rules = insightRules.map((rule) => `<li><code>${escapeHtml(rule.name)}</code>: ${escapeHtml(rule.description)}</li>`).join('');
  return `<footer>
  <h2>How this page is made</h2>
  <p>Every number is computed from this run's result files and the published history by the code in <code>src/report</code>. Nothing on the page is written by hand or by a model at report time. A test counts once per project; the pass rate leaves skipped tests out; trends count nightly runs only and say how many runs they rest on.</p>
  <h3>The rules behind the findings</h3>
  <ul>${rules}</ul>
</footer>`;
}

export function renderReportPage(input: ReportPageInput): string {
  const { statistics, trends, findings, historyNotice, trigger, commit, repositoryAddress } = input;
  const metrics = reportMetrics(statistics, trends);
  const commitLink = `<a href="${escapeHtml(`${repositoryAddress}/commit/${commit}`)}"><code>${escapeHtml(commit.slice(0, 7))}</code></a>`;
  const notice = historyNotice === undefined ? '' : `<div class="card notice" role="note"><strong>History:</strong> ${escapeHtml(historyNotice)}</div>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,">
<title>Run report,${escapeHtml(formatUtcTime(statistics.startTime))}: playwright-maistor</title>
<style>
${input.themeStyles}
</style>
</head>
<body>
<a class="skip-link" href="#main">Skip to the report</a>
<div class="page">
<header class="masthead">
  <div>
    <h1>Run report</h1>
    <p class="subtitle">${escapeHtml(formatUtcTime(statistics.startTime))}, ${escapeHtml(trigger)} run, commit ${commitLink}</p>
  </div>
  <nav class="links" aria-label="Other reports">
    <a href="../">All reports</a>
    <a href="../standard/">Playwright's standard report, test by test</a>
    <a href="${escapeHtml(repositoryAddress)}">Repository</a>
  </nav>
</header>
<main id="main">
<p class="quiet">This page adds the view across tests and across nights to Playwright's standard report, which keeps every test's steps, traces and screenshots.</p>
${notice}
${renderHeadline(statistics, metrics)}
${renderFindings(findings)}
${renderTrends(trends, metrics)}
${renderProblems(statistics, metrics)}
${renderTime(statistics, metrics)}
${renderBreakdowns(statistics, metrics)}
</main>
${renderRules()}
</div>
</body>
</html>
`;
}
