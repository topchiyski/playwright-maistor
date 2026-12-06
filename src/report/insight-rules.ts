import type { Trends } from './run-history';
import type { RunStatistics } from './run-statistics';

/**
 * Insights, takeaways and improvement ideas, each produced by a named rule over the run's numbers.
 * A rule either fires, with a sentence and the numbers it rests on, or stays silent. No sentence on
 * the page is written by hand or by a model: each comes from a rule below, and the page names it.
 */

export type FindingKind = 'insight' | 'takeaway' | 'idea';

export interface Finding {
  readonly rule: string;
  readonly kind: FindingKind;
  readonly text: string;
  /** The numbers the sentence rests on, shown beside it. */
  readonly evidence: Readonly<Record<string, string>>;
}

/** What every rule may look at: this run's numbers and the nightly trends. */
export interface RuleContext {
  readonly statistics: RunStatistics;
  readonly trends: Trends;
}

export interface InsightRule {
  readonly name: string;
  readonly description: string;
  evaluate(context: RuleContext): Finding[];
}

export function formatSeconds(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(1)} s`;
}

function plural(count: number, singular: string, pluralWord: string): string {
  return `${String(count)} ${count === 1 ? singular : pluralWord}`;
}

/** A slow tail: the slowest twentieth takes at least this many times the median. */
const slowTailFactor = 2;
/** One test is "a large share" of test time from this percentage up, and from twice its fair share up. */
const largeSharePercent = 25;
/** With fewer tests than this, every test is a large share; the rule stays silent. */
const minimumTestsForShare = 3;
/** Skipped tests are worth a look from this percentage of all tests up. */
const skippedSharePercent = 20;
/** A change in run time counts from this percentage up, against the median of earlier nightly runs. */
const durationChangePercent = 20;
/** Browsers differ when their pass rates are this many points apart. */
const browserGapPoints = 5;

export const insightRules: readonly InsightRule[] = [
  {
    name: 'clean-run',
    description: 'Every test that ran passed on its first attempt.',
    evaluate: ({ statistics: { totals } }) => {
      const testsThatRan = totals.passed + totals.failed + totals.flaky;
      if (testsThatRan === 0 || totals.failed > 0 || totals.flaky > 0) {
        return [];
      }
      return [{
        rule: 'clean-run',
        kind: 'takeaway',
        text: `All ${plural(testsThatRan, 'test', 'tests')} that ran passed on the first attempt. No retry was needed.`,
        evidence: { passed: String(totals.passed), ran: String(testsThatRan) },
      }];
    },
  },
  {
    name: 'nothing-ran',
    description: 'No test ran, so the run proves nothing.',
    evaluate: ({ statistics: { totals } }) => {
      if (totals.passed + totals.failed + totals.flaky > 0) {
        return [];
      }
      return [{
        rule: 'nothing-ran',
        kind: 'takeaway',
        text: 'No test ran in this run, so it proves nothing about the product. Check the filters and tags it was started with.',
        evidence: { tests: String(totals.tests), skipped: String(totals.skipped) },
      }];
    },
  },
  {
    name: 'shared-failure-cause',
    description: 'Two or more failed tests share one error: fix one cause, not many tests.',
    evaluate: ({ statistics: { failureGroups } }) =>
      failureGroups
        .filter((group) => group.tests.length >= 2)
        .map((group) => ({
          rule: 'shared-failure-cause',
          kind: 'insight' as const,
          text: `${plural(group.tests.length, 'failed test shares', 'failed tests share')} one error, so one cause may explain them all: "${group.example}".`,
          evidence: { tests: String(group.tests.length), signature: group.signature },
        })),
  },
  {
    name: 'flaky-tests',
    description: 'A test that passed only on a retry hides a timing or data problem.',
    evaluate: ({ statistics: { flakyTests } }) =>
      flakyTests.map((flakyTest) => ({
        rule: 'flaky-tests',
        kind: 'idea' as const,
        text: `"${flakyTest.title}" (${flakyTest.projectName}) passed only after ${plural(flakyTest.attempts - 1, 'retry', 'retries')}. Find out why the first attempt failed before the retry hides it again.`,
        evidence: { attempts: String(flakyTest.attempts), project: flakyTest.projectName },
      })),
  },
  {
    name: 'retry-cost',
    description: 'Time spent in attempts that were then retried.',
    evaluate: ({ statistics: { retries } }) => {
      if (retries.retryAttempts === 0) {
        return [];
      }
      return [{
        rule: 'retry-cost',
        kind: 'insight',
        text: `Retries cost ${formatSeconds(retries.retryCostMilliseconds)} in this run, across ${plural(retries.testsRetried, 'test', 'tests')}.`,
        evidence: { retryAttempts: String(retries.retryAttempts), retryCost: formatSeconds(retries.retryCostMilliseconds) },
      }];
    },
  },
  {
    name: 'slow-tail',
    description: `The 95th percentile duration is at least ${String(slowTailFactor)} times the median.`,
    evaluate: ({ statistics: { durations } }) => {
      const { medianMilliseconds, percentile95Milliseconds } = durations;
      if (medianMilliseconds === undefined || percentile95Milliseconds === undefined || medianMilliseconds === 0) {
        return [];
      }
      const factor = percentile95Milliseconds / medianMilliseconds;
      if (factor < slowTailFactor) {
        return [];
      }
      return [{
        rule: 'slow-tail',
        kind: 'insight',
        text: `The slowest tests take ${factor.toFixed(1)} times as long as a typical one. A few slow tests set the pace of the whole run.`,
        evidence: { median: formatSeconds(medianMilliseconds), percentile95: formatSeconds(percentile95Milliseconds) },
      }];
    },
  },
  {
    name: 'one-test-large-share',
    description: `Among ${String(minimumTestsForShare)} or more tests, one takes at least ${String(largeSharePercent)}% of all test time and at least twice its fair share.`,
    evaluate: ({ statistics: { durations, totals } }) => {
      const slowestTest = durations.slowest[0];
      const testsThatRan = totals.passed + totals.failed + totals.flaky;
      if (slowestTest === undefined || durations.testTimeMilliseconds === 0 || testsThatRan < minimumTestsForShare) {
        return [];
      }
      const sharePercent = (slowestTest.durationMilliseconds / durations.testTimeMilliseconds) * 100;
      const fairSharePercent = 100 / testsThatRan;
      if (sharePercent < largeSharePercent || sharePercent < 2 * fairSharePercent) {
        return [];
      }
      return [{
        rule: 'one-test-large-share',
        kind: 'idea',
        text: `"${slowestTest.title}" (${slowestTest.projectName}) takes ${sharePercent.toFixed(0)}% of all test time. Splitting it or setting up its data through the API would shorten the run most.`,
        evidence: { duration: formatSeconds(slowestTest.durationMilliseconds), testTime: formatSeconds(durations.testTimeMilliseconds) },
      }];
    },
  },
  {
    name: 'many-skipped',
    description: `At least ${String(skippedSharePercent)}% of tests were skipped.`,
    evaluate: ({ statistics: { totals } }) => {
      if (totals.tests === 0) {
        return [];
      }
      const sharePercent = (totals.skipped / totals.tests) * 100;
      if (sharePercent < skippedSharePercent) {
        return [];
      }
      return [{
        rule: 'many-skipped',
        kind: 'idea',
        text: `${plural(totals.skipped, 'test was', 'tests were')} skipped (${sharePercent.toFixed(0)}%). Check that each skip is still meant, and that it says why.`,
        evidence: { skipped: String(totals.skipped), tests: String(totals.tests) },
      }];
    },
  },
  {
    name: 'browser-gap',
    description: `Browsers whose pass rates differ by at least ${String(browserGapPoints)} points.`,
    evaluate: ({ statistics: { byBrowser } }) => {
      const rated = byBrowser.filter((browser) => browser.passRatePercent !== undefined);
      if (rated.length < 2) {
        return [];
      }
      const sorted = [...rated].sort((first, second) => (first.passRatePercent ?? 0) - (second.passRatePercent ?? 0));
      const lowest = sorted[0];
      const highest = sorted.at(-1);
      if (lowest === undefined || highest === undefined) {
        return [];
      }
      const gap = (highest.passRatePercent ?? 0) - (lowest.passRatePercent ?? 0);
      if (gap < browserGapPoints) {
        return [];
      }
      return [{
        rule: 'browser-gap',
        kind: 'insight',
        text: `${lowest.name} passes ${gap.toFixed(1)} points less often than ${highest.name}. The difference points at browser behaviour, not at the product alone.`,
        evidence: { [lowest.name]: `${String(lowest.passRatePercent)}%`, [highest.name]: `${String(highest.passRatePercent)}%` },
      }];
    },
  },
  {
    name: 'pass-rate-trend',
    description: 'The pass rate of this nightly run against the previous nightly run.',
    evaluate: ({ trends }) => {
      if (!trends.canDraw) {
        return [];
      }
      const latest = trends.points.at(-1)?.passRatePercent;
      const previous = trends.points.at(-2)?.passRatePercent;
      if (latest === undefined || previous === undefined || latest === previous) {
        return [];
      }
      const direction = latest > previous ? 'rose' : 'fell';
      return [{
        rule: 'pass-rate-trend',
        kind: 'insight',
        text: `The nightly pass rate ${direction} from ${String(previous)}% to ${String(latest)}%${trends.caution === undefined ? '' : `, ${trends.caution}`}.`,
        evidence: { previous: `${String(previous)}%`, latest: `${String(latest)}%`, nightlyRuns: String(trends.nightlyRuns) },
      }];
    },
  },
  {
    name: 'run-time-change',
    description: `The latest nightly run time against the median of earlier ones, from ${String(durationChangePercent)}% change up.`,
    evaluate: ({ trends }) => {
      if (!trends.canDraw) {
        return [];
      }
      const latest = trends.points.at(-1)?.runDurationMilliseconds;
      const earlierRunDurations = trends.points
        .slice(0, -1)
        .map((point) => point.runDurationMilliseconds)
        .sort((first, second) => first - second);
      const typicalEarlierDuration = earlierRunDurations[Math.floor((earlierRunDurations.length - 1) / 2)];
      if (latest === undefined || typicalEarlierDuration === undefined || typicalEarlierDuration === 0) {
        return [];
      }
      const changePercent = ((latest - typicalEarlierDuration) / typicalEarlierDuration) * 100;
      if (Math.abs(changePercent) < durationChangePercent) {
        return [];
      }
      return [{
        rule: 'run-time-change',
        kind: 'insight',
        text: `The latest nightly run took ${Math.abs(changePercent).toFixed(0)}% ${changePercent > 0 ? 'longer' : 'less time'} than the typical earlier one${trends.caution === undefined ? '' : `, ${trends.caution}`}.`,
        evidence: { latest: formatSeconds(latest), typicalEarlier: formatSeconds(typicalEarlierDuration) },
      }];
    },
  },
];

export function evaluateInsightRules(statistics: RunStatistics, trends: Trends): Finding[] {
  return insightRules.flatMap((rule) => rule.evaluate({ statistics, trends }));
}
