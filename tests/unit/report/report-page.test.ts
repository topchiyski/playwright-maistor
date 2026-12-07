import { describe, expect, test } from 'vitest';

import { evaluateInsightRules } from '../../../src/report/insight-rules';
import { renderLandingPage } from '../../../src/report/landing-page';
import { escapeHtml, formatDuration, formatPercent, formatUtcTime, renderReportPage, reportMetrics } from '../../../src/report/report-page';
import { computeTrends, type HistoryEntry } from '../../../src/report/run-history';
import { readPlaywrightJsonReport } from '../../../src/report/run-results';
import { computeRunStatistics } from '../../../src/report/run-statistics';
import { madeUpReport } from '../support/report/made-up-report';

const statistics = computeRunStatistics(
  readPlaywrightJsonReport(
    madeUpReport([
      { title: 'home <page>', tags: ['@smoke'], status: 'expected', attempts: [{ status: 'passed', durationMilliseconds: 1500 }] },
      { title: 'cart', projectName: 'sample-webkit', status: 'unexpected', attempts: [{ status: 'failed', durationMilliseconds: 900, errorMessage: 'Expected "<b>"' }] },
    ]),
  ),
);
const trends = computeTrends({ formatVersion: 1, entries: [] });

function pageMetrics(html: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const match of html.matchAll(/<span data-metric="([^"]+)">([^<]*)<\/span>/g)) {
    found[match[1] ?? ''] = match[2] ?? '';
  }
  return found;
}

describe('formatting', () => {
  test('durations, percentages and times', () => {
    expect(formatDuration(1234)).toBe('1.2 s');
    expect(formatDuration(125_000)).toBe('2 min 05 s');
    expect(formatDuration(undefined)).toBe('not measured');
    expect(formatPercent(50)).toBe('50.0%');
    expect(formatPercent(undefined)).toBe('not measured');
    expect(formatUtcTime('2026-12-06T03:17:00.000Z')).toBe('6 Dec 2026, 03:17 UTC');
  });

  test('escapes everything a test title or error could carry', () => {
    expect(escapeHtml(`<script>"a" & 'b'</script>`)).toBe('&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;');
  });
});

describe('the report page', () => {
  const html = renderReportPage({
    statistics,
    trends,
    findings: evaluateInsightRules(statistics, trends),
    historyNotice: 'No earlier history was published, so this run starts a new one.',
    trigger: 'nightly',
    commit: '0123456789abcdef',
    repositoryAddress: 'https://github.com/example/repository',
    themeStyles: ':root { --text: black; }',
  });

  test('shows every number through its metric, with the value the module computed', () => {
    const metrics = reportMetrics(statistics, trends);
    const shownMetrics = pageMetrics(html);
    for (const [name, value] of Object.entries(shownMetrics)) {
      expect(metrics[name], name).toBe(value);
    }
    expect(shownMetrics['totals.passRate']).toBe('50.0%');
    expect(shownMetrics['browser.WebKit.failed']).toBe('1');
  });

  test('escapes titles and error text from the run', () => {
    expect(html).toContain('home &lt;page&gt;');
    expect(html).toContain('Expected &quot;&lt;b&gt;&quot;');
    expect(html).not.toContain('<page>');
  });

  test('says when the history started again, and why a trend is missing', () => {
    expect(html).toContain('No earlier history was published');
    expect(html).toContain('A trend needs at least two nightly runs.');
  });

  test('says the nightly run count once, through its metric', () => {
    const nightlyEntry = (day: number): HistoryEntry => ({
      startTime: `2026-12-${String(day).padStart(2, '0')}T03:17:00.000Z`,
      trigger: 'nightly',
      commit: 'abc1234',
      tests: 1,
      passed: 1,
      failed: 0,
      flaky: 0,
      skipped: 0,
      runDurationMilliseconds: 60_000,
    });
    const trendsIntroduction = (nightlyRuns: number): string => {
      const nightlyTrends = computeTrends({ formatVersion: 1, entries: [...Array.from({ length: nightlyRuns }).keys()].map((index) => nightlyEntry(index + 1)) });
      const reportHtml = renderReportPage({
        statistics,
        trends: nightlyTrends,
        findings: [],
        historyNotice: '',
        trigger: 'nightly',
        commit: '0123456789abcdef',
        repositoryAddress: 'https://github.com/example/repository',
        themeStyles: '',
      });
      return (/<p class="quiet small">(Nightly runs only[^]*?)<\/p>/.exec(reportHtml)?.[1] ?? '').replaceAll(/<[^>]+>/g, '');
    };
    const handRunsSentence = ' Runs started by hand are kept in the history but left out of the trends.';
    expect(trendsIntroduction(0)).toBe(`Nightly runs only, based on 0 runs so far.${handRunsSentence}`);
    expect(trendsIntroduction(1)).toBe(`Nightly runs only, based on 1 run so far.${handRunsSentence}`);
    expect(trendsIntroduction(6)).toBe(`Nightly runs only, based on 6 runs so far.${handRunsSentence}`);
    expect(trendsIntroduction(7)).toBe(`Nightly runs only: 7 so far.${handRunsSentence}`);
    expect(html).toContain('<strong>based on <span data-metric="trends.nightlyRuns">0</span> runs so far</strong>');
  });

  test('loads nothing from outside the page', () => {
    expect(html).not.toMatch(/<script|@import|src="http|<link[^>]+href="http/);
    expect(html).toContain('<link rel="icon" href="data:,">');
  });
});

describe('the landing page', () => {
  test('links both reports and the guide, and shows the mutation score when there is one', () => {
    const html = renderLandingPage({ statistics, mutationScorePercent: 81.5, repositoryAddress: 'https://github.com/example/repository', themeStyles: '' });
    expect(html).toContain('href="standard/"');
    expect(html).toContain('href="custom/"');
    expect(html).toContain('<a class="open" href="guide/">Open the migration guide</a>');
    expect(html).toContain('<div class="score" data-metric="mutation.score">81.5%</div>');
  });

  test('says when there is no mutation report', () => {
    const html = renderLandingPage({ statistics, mutationScorePercent: undefined, repositoryAddress: 'https://github.com/example/repository', themeStyles: '' });
    expect(html).toContain('This run made no mutation report.');
    expect(html).not.toContain('href="mutation/"');
    expect(html).toContain('href="guide/"');
  });

  test('says where the traces are when the site build left them out, and only then', () => {
    const base = { statistics, mutationScorePercent: undefined, repositoryAddress: 'https://github.com/example/repository', themeStyles: '' };
    const withoutTraces = renderLandingPage({ ...base, tracesLeftOut: true });
    expect(withoutTraces).toContain("This run's traces were too big to publish");
    expect(withoutTraces).toContain('href="https://github.com/example/repository/actions/workflows/nightly.yml"');
    expect(renderLandingPage({ ...base, tracesLeftOut: false })).not.toContain('too big to publish');
    expect(renderLandingPage(base)).not.toContain('too big to publish');
  });
});
