import { describe, expect, test } from 'vitest';

import { formatSeconds, insightRules, type Finding } from '../../../src/report/insight-rules';
import type { TrendPoint, Trends } from '../../../src/report/run-history';
import type { NamedCounts, RunStatistics, StatusCounts } from '../../../src/report/run-statistics';

// Each rule on its own, from hand-made numbers: the exact sentence and evidence when it fires, and
// silence just past each threshold. The numbers are made up; see src/report/insight-rules.ts.

function totalsOf(counts: { passed?: number; failed?: number; flaky?: number; skipped?: number }): StatusCounts {
  const { passed = 0, failed = 0, flaky = 0, skipped = 0 } = counts;
  return { tests: passed + failed + flaky + skipped, passed, failed, flaky, skipped, passRatePercent: undefined };
}

const quietStatistics: RunStatistics = {
  startTime: '2026-12-07T03:17:00.000Z',
  runDurationMilliseconds: 60_000,
  totals: totalsOf({ passed: 1, failed: 1 }),
  byTag: [],
  byProject: [],
  byBrowser: [],
  flakyTests: [],
  durations: { testTimeMilliseconds: 0, medianMilliseconds: undefined, percentile95Milliseconds: undefined, slowest: [] },
  retries: { testsRetried: 0, retryAttempts: 0, retryCostMilliseconds: 0 },
  failureGroups: [],
};

const statisticsWith = (changes: Partial<RunStatistics>): RunStatistics => ({ ...quietStatistics, ...changes });
const durationsWith = (changes: Partial<RunStatistics['durations']>): RunStatistics['durations'] => ({ ...quietStatistics.durations, ...changes });

const noTrends: Trends = { nightlyRuns: 0, canDraw: false, caution: undefined, points: [] };

function trendPoint(passRatePercent: number | undefined, runSeconds = 60): TrendPoint {
  return { startTime: '2026-12-07T03:17:00.000Z', passRatePercent, flaky: 0, runDurationMilliseconds: runSeconds * 1000 };
}

function trendsOf(points: readonly TrendPoint[], caution?: string): Trends {
  return { nightlyRuns: points.length, canDraw: true, caution, points };
}

function findingsOf(ruleName: string, statistics: RunStatistics, trends: Trends = noTrends): Finding[] {
  const rule = insightRules.find((candidate) => candidate.name === ruleName);
  if (rule === undefined) {
    throw new Error(`No rule named ${ruleName}.`);
  }
  return rule.evaluate({ statistics, trends });
}

const browserCounts = (name: string, passRatePercent: number | undefined): NamedCounts => ({ name, ...totalsOf({ passed: 1 }), passRatePercent });

describe('the rule list', () => {
  test('names every rule once, in the order the page shows them, each with its description', () => {
    expect(insightRules.map((rule) => [rule.name, rule.description])).toEqual([
      ['clean-run', 'Every test that ran passed on its first attempt.'],
      ['nothing-ran', 'No test ran, so the run proves nothing.'],
      ['shared-failure-cause', 'Two or more failed tests share one error: fix one cause, not many tests.'],
      ['flaky-tests', 'A test that passed only on a retry hides a timing or data problem.'],
      ['retry-cost', 'Time spent in attempts that were then retried.'],
      ['slow-tail', 'The 95th percentile duration is at least 2 times the median.'],
      ['one-test-large-share', 'Among 3 or more tests, one takes at least 25% of all test time and at least twice its fair share.'],
      ['many-skipped', 'At least 20% of tests were skipped.'],
      ['browser-gap', 'Browsers whose pass rates differ by at least 5 points.'],
      ['pass-rate-trend', 'The pass rate of this nightly run against the previous nightly run.'],
      ['run-time-change', 'The latest nightly run time against the median of earlier ones, from 20% change up.'],
    ]);
  });

  test('seconds are shown with one decimal', () => {
    expect(formatSeconds(1234)).toBe('1.2 s');
    expect(formatSeconds(0)).toBe('0.0 s');
  });
});

describe('clean-run', () => {
  test('fires when every test that ran passed, counting them', () => {
    expect(findingsOf('clean-run', statisticsWith({ totals: totalsOf({ passed: 3, skipped: 1 }) }))).toEqual([
      {
        rule: 'clean-run',
        kind: 'takeaway',
        text: 'All 3 tests that ran passed on the first attempt. No retry was needed.',
        evidence: { passed: '3', ran: '3' },
      },
    ]);
  });

  test('says "test", not "tests", for a single test', () => {
    expect(findingsOf('clean-run', statisticsWith({ totals: totalsOf({ passed: 1 }) }))[0]?.text).toBe(
      'All 1 test that ran passed on the first attempt. No retry was needed.',
    );
  });

  test('stays silent with a failure, a flaky test, or nothing run', () => {
    expect(findingsOf('clean-run', statisticsWith({ totals: totalsOf({ passed: 3, failed: 1 }) }))).toEqual([]);
    expect(findingsOf('clean-run', statisticsWith({ totals: totalsOf({ passed: 3, flaky: 1 }) }))).toEqual([]);
    expect(findingsOf('clean-run', statisticsWith({ totals: totalsOf({ skipped: 2 }) }))).toEqual([]);
  });
});

describe('nothing-ran', () => {
  test('fires when every test was skipped', () => {
    expect(findingsOf('nothing-ran', statisticsWith({ totals: totalsOf({ skipped: 2 }) }))).toEqual([
      {
        rule: 'nothing-ran',
        kind: 'takeaway',
        text: 'No test ran in this run, so it proves nothing about the product. Check the filters and tags it was started with.',
        evidence: { tests: '2', skipped: '2' },
      },
    ]);
  });

  test('stays silent when only a failure, or only a flaky test, ran', () => {
    expect(findingsOf('nothing-ran', statisticsWith({ totals: totalsOf({ failed: 1 }) }))).toEqual([]);
    expect(findingsOf('nothing-ran', statisticsWith({ totals: totalsOf({ flaky: 1 }) }))).toEqual([]);
  });
});

describe('shared-failure-cause', () => {
  const failedTest = (title: string): { title: string; projectName: string } => ({ title, projectName: 'sample-chromium' });

  test('fires once for each error shared by two or more failed tests, and never for a lone failure', () => {
    const failureGroups = [
      { signature: 'Timeout #ms exceeded', example: 'Timeout 5000ms exceeded', tests: [failedTest('lone')] },
      { signature: 'Site answered ###', example: 'Site answered 500', tests: [failedTest('one'), failedTest('two')] },
    ];
    expect(findingsOf('shared-failure-cause', statisticsWith({ failureGroups }))).toEqual([
      {
        rule: 'shared-failure-cause',
        kind: 'insight',
        text: '2 failed tests share one error, so one cause may explain them all: "Site answered 500".',
        evidence: { tests: '2', signature: 'Site answered ###' },
      },
    ]);
  });
});

describe('flaky-tests', () => {
  test('names each flaky test, its project and its retries', () => {
    const flakyTests = [
      { title: 'cart badge', projectName: 'sample-webkit', attempts: 2 },
      { title: 'search', projectName: 'sample-firefox', attempts: 3 },
    ];
    expect(findingsOf('flaky-tests', statisticsWith({ flakyTests }))).toEqual([
      {
        rule: 'flaky-tests',
        kind: 'idea',
        text: '"cart badge" (sample-webkit) passed only after 1 retry. Find out why the first attempt failed before the retry hides it again.',
        evidence: { attempts: '2', project: 'sample-webkit' },
      },
      {
        rule: 'flaky-tests',
        kind: 'idea',
        text: '"search" (sample-firefox) passed only after 2 retries. Find out why the first attempt failed before the retry hides it again.',
        evidence: { attempts: '3', project: 'sample-firefox' },
      },
    ]);
  });
});

describe('retry-cost', () => {
  test('gives the time lost to retried attempts', () => {
    const retries = { testsRetried: 2, retryAttempts: 3, retryCostMilliseconds: 4500 };
    expect(findingsOf('retry-cost', statisticsWith({ retries }))).toEqual([
      {
        rule: 'retry-cost',
        kind: 'insight',
        text: 'Retries cost 4.5 s in this run, across 2 tests.',
        evidence: { retryAttempts: '3', retryCost: '4.5 s' },
      },
    ]);
  });

  test('says "test", not "tests", for a single retried test, and stays silent without retries', () => {
    const oneRetry = { testsRetried: 1, retryAttempts: 1, retryCostMilliseconds: 900 };
    expect(findingsOf('retry-cost', statisticsWith({ retries: oneRetry }))[0]?.text).toBe('Retries cost 0.9 s in this run, across 1 test.');
    expect(findingsOf('retry-cost', quietStatistics)).toEqual([]);
  });
});

describe('slow-tail', () => {
  test('fires from exactly twice the median', () => {
    const durations = durationsWith({ medianMilliseconds: 1000, percentile95Milliseconds: 2000 });
    expect(findingsOf('slow-tail', statisticsWith({ durations }))).toEqual([
      {
        rule: 'slow-tail',
        kind: 'insight',
        text: 'The slowest tests take 2.0 times as long as a typical one. A few slow tests set the pace of the whole run.',
        evidence: { median: '1.0 s', percentile95: '2.0 s' },
      },
    ]);
  });

  test('stays silent just under twice the median, and without a median or 95th percentile', () => {
    expect(findingsOf('slow-tail', statisticsWith({ durations: durationsWith({ medianMilliseconds: 1000, percentile95Milliseconds: 1999 }) }))).toEqual([]);
    expect(findingsOf('slow-tail', statisticsWith({ durations: durationsWith({ medianMilliseconds: undefined, percentile95Milliseconds: 2000 }) }))).toEqual([]);
    expect(findingsOf('slow-tail', statisticsWith({ durations: durationsWith({ medianMilliseconds: 1000, percentile95Milliseconds: undefined }) }))).toEqual([]);
    expect(findingsOf('slow-tail', statisticsWith({ durations: durationsWith({ medianMilliseconds: 0, percentile95Milliseconds: 2000 }) }))).toEqual([]);
  });
});

describe('one-test-large-share', () => {
  const checkoutTest = (durationMilliseconds: number): { title: string; projectName: string; durationMilliseconds: number } => ({
    title: 'checkout',
    projectName: 'sample-chromium',
    durationMilliseconds,
  });
  const largeShareFindings = (counts: Parameters<typeof totalsOf>[0], slowestMilliseconds: number, testTimeMilliseconds = 10_000): Finding[] =>
    findingsOf(
      'one-test-large-share',
      statisticsWith({ totals: totalsOf(counts), durations: durationsWith({ testTimeMilliseconds, slowest: [checkoutTest(slowestMilliseconds)] }) }),
    );

  test('fires at exactly 25% of the test time when that is also twice the fair share', () => {
    expect(largeShareFindings({ passed: 8 }, 2500)).toEqual([
      {
        rule: 'one-test-large-share',
        kind: 'idea',
        text: '"checkout" (sample-chromium) takes 25% of all test time. Splitting it or setting up its data through the API would shorten the run most.',
        evidence: { duration: '2.5 s', testTime: '10.0 s' },
      },
    ]);
  });

  test('stays silent just under 25%, and under twice the fair share', () => {
    expect(largeShareFindings({ passed: 8 }, 2499)).toEqual([]);
    // Four tests: a fair share is 25%, so 40% is under twice that.
    expect(largeShareFindings({ passed: 4 }, 4000)).toEqual([]);
  });

  test('counts passed, failed and flaky tests that ran, from three up', () => {
    expect(largeShareFindings({ passed: 1, failed: 1, flaky: 1, skipped: 5 }, 9000)).toHaveLength(1);
    expect(largeShareFindings({ passed: 2, skipped: 5 }, 9000)).toEqual([]);
  });

  test('stays silent without a slowest test or without test time', () => {
    expect(findingsOf('one-test-large-share', statisticsWith({ totals: totalsOf({ passed: 5 }), durations: durationsWith({ testTimeMilliseconds: 10_000 }) }))).toEqual([]);
    expect(largeShareFindings({ passed: 5 }, 1000, 0)).toEqual([]);
  });
});

describe('many-skipped', () => {
  test('fires from exactly 20% skipped, with "test was" for one', () => {
    expect(findingsOf('many-skipped', statisticsWith({ totals: totalsOf({ passed: 4, skipped: 1 }) }))).toEqual([
      {
        rule: 'many-skipped',
        kind: 'idea',
        text: '1 test was skipped (20%). Check that each skip is still meant, and that it says why.',
        evidence: { skipped: '1', tests: '5' },
      },
    ]);
    expect(findingsOf('many-skipped', statisticsWith({ totals: totalsOf({ passed: 8, skipped: 2 }) }))[0]?.text).toBe(
      '2 tests were skipped (20%). Check that each skip is still meant, and that it says why.',
    );
  });

  test('stays silent under 20%, and with no tests', () => {
    expect(findingsOf('many-skipped', statisticsWith({ totals: totalsOf({ passed: 5, skipped: 1 }) }))).toEqual([]);
    expect(findingsOf('many-skipped', statisticsWith({ totals: totalsOf({}) }))).toEqual([]);
  });
});

describe('browser-gap', () => {
  test('compares the lowest and the highest pass rate, from exactly 5 points, leaving out browsers with none', () => {
    // Browser names are the evidence keys, as on the page.
    const lowestPassRateBrowser = 'Firefox';
    const highestPassRateBrowser = 'Chromium';
    const byBrowser = [browserCounts(highestPassRateBrowser, 100), browserCounts('WebKit', 97.5), browserCounts(lowestPassRateBrowser, 95), browserCounts('Edge', undefined)];
    expect(findingsOf('browser-gap', statisticsWith({ byBrowser }))).toEqual([
      {
        rule: 'browser-gap',
        kind: 'insight',
        text: 'Firefox passes 5.0 points less often than Chromium. The difference points at browser behaviour, not at the product alone.',
        evidence: { [lowestPassRateBrowser]: '95%', [highestPassRateBrowser]: '100%' },
      },
    ]);
  });

  test('stays silent under 5 points, and with fewer than two rated browsers', () => {
    expect(findingsOf('browser-gap', statisticsWith({ byBrowser: [browserCounts('Chromium', 100), browserCounts('Firefox', 95.5)] }))).toEqual([]);
    expect(findingsOf('browser-gap', statisticsWith({ byBrowser: [browserCounts('Chromium', 100), browserCounts('WebKit', undefined)] }))).toEqual([]);
    expect(findingsOf('browser-gap', statisticsWith({ byBrowser: [browserCounts('Chromium', 40)] }))).toEqual([]);
  });
});

describe('pass-rate-trend', () => {
  test('compares the last two nightly runs, with the caution while runs are few', () => {
    expect(findingsOf('pass-rate-trend', quietStatistics, trendsOf([trendPoint(90), trendPoint(95), trendPoint(100)], 'based on 3 runs so far'))).toEqual([
      {
        rule: 'pass-rate-trend',
        kind: 'insight',
        text: 'The nightly pass rate rose from 95% to 100%, based on 3 runs so far.',
        evidence: { previous: '95%', latest: '100%', nightlyRuns: '3' },
      },
    ]);
  });

  test('says "fell", without a caution from seven runs up', () => {
    expect(findingsOf('pass-rate-trend', quietStatistics, trendsOf([trendPoint(100), trendPoint(90)]))[0]?.text).toBe('The nightly pass rate fell from 100% to 90%.');
  });

  test('stays silent when unchanged, when a rate is missing, or when trends cannot be drawn', () => {
    expect(findingsOf('pass-rate-trend', quietStatistics, trendsOf([trendPoint(90), trendPoint(90)]))).toEqual([]);
    expect(findingsOf('pass-rate-trend', quietStatistics, trendsOf([trendPoint(90), trendPoint(undefined)]))).toEqual([]);
    expect(findingsOf('pass-rate-trend', quietStatistics, trendsOf([trendPoint(undefined), trendPoint(90)]))).toEqual([]);
    expect(findingsOf('pass-rate-trend', quietStatistics, { ...trendsOf([trendPoint(90), trendPoint(100)]), canDraw: false })).toEqual([]);
  });
});

describe('run-time-change', () => {
  test('compares the latest run with the median of the earlier ones, in any order', () => {
    const trends = trendsOf([trendPoint(100, 100), trendPoint(100, 60), trendPoint(100, 80), trendPoint(100, 120)], 'based on 4 runs so far');
    expect(findingsOf('run-time-change', quietStatistics, trends)).toEqual([
      {
        rule: 'run-time-change',
        kind: 'insight',
        text: 'The latest nightly run took 50% longer than the typical earlier one, based on 4 runs so far.',
        evidence: { latest: '120.0 s', typicalEarlier: '80.0 s' },
      },
    ]);
  });

  test('takes the lower middle of an even number of earlier runs, and leaves the latest out of them', () => {
    expect(findingsOf('run-time-change', quietStatistics, trendsOf([trendPoint(100, 100), trendPoint(100, 60), trendPoint(100, 75)]))[0]?.text).toBe(
      'The latest nightly run took 25% longer than the typical earlier one.',
    );
  });

  test('says "less time" from exactly 20% shorter, and stays silent under 20%', () => {
    expect(findingsOf('run-time-change', quietStatistics, trendsOf([trendPoint(100, 100), trendPoint(100, 100), trendPoint(100, 80)]))[0]?.text).toBe(
      'The latest nightly run took 20% less time than the typical earlier one.',
    );
    expect(findingsOf('run-time-change', quietStatistics, trendsOf([trendPoint(100, 100), trendPoint(100, 100), trendPoint(100, 119)]))).toEqual([]);
  });

  test('stays silent with no earlier run, an earlier time of zero, or trends that cannot be drawn', () => {
    expect(findingsOf('run-time-change', quietStatistics, trendsOf([trendPoint(100, 60)]))).toEqual([]);
    expect(findingsOf('run-time-change', quietStatistics, trendsOf([trendPoint(100, 0), trendPoint(100, 0), trendPoint(100, 60)]))).toEqual([]);
    expect(findingsOf('run-time-change', quietStatistics, { ...trendsOf([trendPoint(100, 60), trendPoint(100, 120)]), canDraw: false })).toEqual([]);
  });
});
