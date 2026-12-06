/**
 * Builds the published site from one run:
 *   site/index.html            the landing page, both reports side by side
 *   site/standard/             Playwright's standard HTML report, copied as it is
 *   site/custom/index.html     the run report
 *   site/custom/metrics.json   every number on the run report, by name (checked against the page)
 *   site/history/history.json  the history, this run appended
 *   site/mutation/             StrykerJS's HTML report and badge.json, when the run made one
 *
 * Run: npx jiti scripts/build-site.ts --trigger nightly --commit <sha> [--previous-history <file>]
 * Every number comes from the files named below; see docs/decisions/0010.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { evaluateInsightRules } from '../src/report/insight-rules';
import { renderLandingPage } from '../src/report/landing-page';
import { countMutants, mutationBadge, mutationScorePercent } from '../src/report/mutation-score';
import { renderReportPage, reportMetrics } from '../src/report/report-page';
import { appendToHistory, computeTrends, readHistory, summarizeRun, type RunTrigger } from '../src/report/run-history';
import { readPlaywrightJsonReport } from '../src/report/run-results';
import { computeRunStatistics } from '../src/report/run-statistics';

const { values: options } = parseArgs({
  options: {
    trigger: { type: 'string' },
    commit: { type: 'string' },
    'previous-history': { type: 'string' },
    results: { type: 'string', default: 'test-results/results.json' },
    'standard-report': { type: 'string', default: 'playwright-report' },
    'mutation-report': { type: 'string', default: 'reports/mutation' },
    'stryker-config': { type: 'string', default: 'stryker.config.json' },
    output: { type: 'string', default: 'site' },
    repository: { type: 'string', default: 'https://github.com/topchiyski/playwright-maistor' },
  },
});

function readTrigger(value: string | undefined): RunTrigger {
  if (value === 'nightly' || value === 'on demand') {
    return value;
  }
  throw new Error('--trigger must be "nightly" or "on demand".');
}

const trigger = readTrigger(options.trigger);
const commit = options.commit ?? '';
if (!/^[0-9a-f]{7,40}$/.test(commit)) {
  throw new Error('--commit must be a commit hash.');
}
const output = options.output;
const themeStyles = readFileSync(new URL('../src/report/theme.css', import.meta.url), 'utf8');

// The run and its numbers.
const statistics = computeRunStatistics(readPlaywrightJsonReport(JSON.parse(readFileSync(options.results, 'utf8')) as unknown));

// The history: the published one, or a new one, with this run added.
const previousHistoryFile = options['previous-history'];
const previousText = previousHistoryFile !== undefined && existsSync(previousHistoryFile) ? readFileSync(previousHistoryFile, 'utf8') : undefined;
const { history: previousHistory, notice } = readHistory(previousText);
const history = appendToHistory(previousHistory, summarizeRun(statistics, trigger, commit));
const trends = computeTrends(history);
const findings = evaluateInsightRules(statistics, trends);

mkdirSync(path.join(output, 'custom'), { recursive: true });
mkdirSync(path.join(output, 'history'), { recursive: true });
writeFileSync(
  path.join(output, 'custom', 'index.html'),
  renderReportPage({ statistics, trends, findings, historyNotice: notice, trigger, commit, repositoryAddress: options.repository, themeStyles }),
);
writeFileSync(path.join(output, 'custom', 'metrics.json'), `${JSON.stringify(reportMetrics(statistics, trends), undefined, 2)}\n`);
writeFileSync(path.join(output, 'history', 'history.json'), `${JSON.stringify(history, undefined, 2)}\n`);

// Playwright's standard report, unchanged.
if (existsSync(options['standard-report'])) {
  cpSync(options['standard-report'], path.join(output, 'standard'), { recursive: true });
}

// The mutation report and its badge, when this run made one.
let scorePercent: number | undefined;
const mutationJson = path.join(options['mutation-report'], 'mutation.json');
if (existsSync(mutationJson)) {
  scorePercent = mutationScorePercent(countMutants(JSON.parse(readFileSync(mutationJson, 'utf8')) as unknown));
  const strykerConfiguration = JSON.parse(readFileSync(options['stryker-config'], 'utf8')) as { thresholds: { high: number; low: number } };
  cpSync(options['mutation-report'], path.join(output, 'mutation'), { recursive: true });
  // StrykerJS records the folder it ran in (projectRoot, and paths in error stacks); the site never
  // carries the build machine's folder, in any of the forms it is written in.
  const projectRoot = process.cwd();
  const rootForms = [JSON.stringify(projectRoot).slice(1, -1), projectRoot, projectRoot.replaceAll('\\', '/')];
  for (const fileName of ['index.html', 'mutation.json']) {
    const filePath = path.join(output, 'mutation', fileName);
    if (existsSync(filePath)) {
      const text = readFileSync(filePath, 'utf8');
      writeFileSync(filePath, rootForms.reduce((result, form) => result.replaceAll(form, '.'), text));
    }
  }
  const badge = mutationBadge(scorePercent, strykerConfiguration.thresholds.high, strykerConfiguration.thresholds.low);
  writeFileSync(path.join(output, 'mutation', 'badge.json'), `${JSON.stringify(badge)}\n`);
}

writeFileSync(
  path.join(output, 'index.html'),
  renderLandingPage({ statistics, mutationScorePercent: scorePercent, repositoryAddress: options.repository, themeStyles }),
);

console.log(
  `Site built in ${output}: ${String(statistics.totals.tests)} tests, ${String(findings.length)} findings, ` +
    `${String(history.entries.length)} history entries (${String(trends.nightlyRuns)} nightly), ` +
    `mutation score ${scorePercent === undefined ? 'none' : `${String(scorePercent)}%`}.${notice === undefined ? '' : ` ${notice}`}`,
);
