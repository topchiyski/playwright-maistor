import { describe, expect, test } from 'vitest';

import { ResponseShapeError } from '../../../src/api/response-reader';
import { browserOfProject, firstErrorLine, readPlaywrightJsonReport } from '../../../src/report/run-results';
import { computeRunStatistics, failureSignature, median, nearestRankPercentile } from '../../../src/report/run-statistics';
import { madeUpReport } from '../support/report/made-up-report';

describe('reading the JSON report', () => {
  test('flattens suites into one test per project, with the describe title and tags', () => {
    const results = readPlaywrightJsonReport(
      madeUpReport([{ title: 'adds to cart', tags: ['@ui'], status: 'expected', attempts: [{ status: 'passed', durationMilliseconds: 1200 }] }]),
    );

    expect(results.outcomes).toEqual([
      {
        title: 'shop › adds to cart',
        file: 'shop.spec.ts',
        projectName: 'sample-chromium',
        browserName: 'Chromium',
        tags: ['@ui'],
        status: 'passed',
        attempts: [{ retry: 0, status: 'passed', durationMilliseconds: 1200, errorMessage: undefined }],
      },
    ]);
    expect(results.durationMilliseconds).toBe(60_000);
  });

  test('names the path when a field is missing', () => {
    const report = madeUpReport([]);
    delete report['stats'];

    expect(() => readPlaywrightJsonReport(report)).toThrow(ResponseShapeError);
    expect(() => readPlaywrightJsonReport(report)).toThrow('report.stats must be an object');
  });

  test('keeps only the first line of an error, without colour codes', () => {
    const escape = String.fromCodePoint(27);
    expect(firstErrorLine(`\n${escape}[31mError: expected 1${escape}[39m\n    at shop.spec.ts:4`)).toBe('Error: expected 1');
  });

  test('reads the browser from the project name', () => {
    expect(browserOfProject('sample-firefox')).toBe('Firefox');
    expect(browserOfProject('sample-webkit')).toBe('WebKit');
    expect(browserOfProject('business-flows-chromium')).toBe('Chromium');
  });
});

describe('statistics of one run', () => {
  const results = readPlaywrightJsonReport(
    madeUpReport([
      { title: 'home page', tags: ['@smoke'], status: 'expected', attempts: [{ status: 'passed', durationMilliseconds: 1000 }] },
      { title: 'search', tags: ['@ui'], status: 'expected', attempts: [{ status: 'passed', durationMilliseconds: 3000 }] },
      {
        title: 'cart badge',
        tags: ['@ui'],
        status: 'flaky',
        attempts: [
          { status: 'failed', durationMilliseconds: 4000, errorMessage: 'Timeout 5000ms exceeded' },
          { status: 'passed', durationMilliseconds: 2000 },
        ],
      },
      {
        title: 'sign in',
        projectName: 'sample-firefox',
        tags: ['@ui'],
        status: 'unexpected',
        attempts: [{ status: 'failed', durationMilliseconds: 8000, errorMessage: 'Timeout 5000ms exceeded' }],
      },
      {
        title: 'account',
        projectName: 'sample-firefox',
        status: 'unexpected',
        attempts: [{ status: 'failed', durationMilliseconds: 7000, errorMessage: 'Timeout 3000ms exceeded' }],
      },
      { title: 'visual', tags: ['@visual'], status: 'skipped', attempts: [] },
    ]),
  );
  const statistics = computeRunStatistics(results);

  test('counts every status, and leaves skipped tests out of the pass rate', () => {
    expect(statistics.totals).toEqual({ tests: 6, passed: 2, failed: 2, flaky: 1, skipped: 1, passRatePercent: 60 });
  });

  test('counts by tag, project and browser', () => {
    expect(statistics.byTag.map((tag) => [tag.name, tag.tests])).toEqual([['@smoke', 1], ['@ui', 3], ['@visual', 1]]);
    expect(statistics.byProject.map((project) => [project.name, project.failed])).toEqual([['sample-chromium', 0], ['sample-firefox', 2]]);
    expect(statistics.byBrowser.map((browser) => [browser.name, browser.passRatePercent])).toEqual([['Chromium', 100], ['Firefox', 0]]);
  });

  test('finds the flaky test, and what its retries cost', () => {
    expect(statistics.flakyTests).toEqual([{ title: 'shop › cart badge', projectName: 'sample-chromium', attempts: 2 }]);
    expect(statistics.retries).toEqual({ testsRetried: 1, retryAttempts: 1, retryCostMilliseconds: 4000 });
  });

  test('measures durations over the tests that ran, retries included', () => {
    // Durations: 1000, 3000, 6000 (4000 + 2000), 8000, 7000.
    expect(statistics.durations.testTimeMilliseconds).toBe(25_000);
    expect(statistics.durations.medianMilliseconds).toBe(6000);
    expect(statistics.durations.percentile95Milliseconds).toBe(8000);
    expect(statistics.durations.slowest.map((timed) => timed.title)).toEqual([
      'shop › sign in',
      'shop › account',
      'shop › cart badge',
      'shop › search',
      'shop › home page',
    ]);
  });

  test('groups failures whose errors differ only in numbers', () => {
    expect(statistics.failureGroups).toEqual([
      {
        signature: 'Timeout #ms exceeded',
        example: 'Timeout 5000ms exceeded',
        tests: [
          { title: 'shop › sign in', projectName: 'sample-firefox' },
          { title: 'shop › account', projectName: 'sample-firefox' },
        ],
      },
    ]);
  });
});

describe('an empty run', () => {
  const statistics = computeRunStatistics(readPlaywrightJsonReport(madeUpReport([], 0)));

  test('has no pass rate, never 100 percent', () => {
    expect(statistics.totals).toEqual({ tests: 0, passed: 0, failed: 0, flaky: 0, skipped: 0, passRatePercent: undefined });
  });

  test('has no median and no percentile', () => {
    expect(statistics.durations).toEqual({ testTimeMilliseconds: 0, medianMilliseconds: undefined, percentile95Milliseconds: undefined, slowest: [] });
    expect(statistics.failureGroups).toEqual([]);
  });
});

describe('the measures', () => {
  test('median of odd and even counts', () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeUndefined();
  });

  test('nearest rank percentile', () => {
    const values = [...Array.from({ length: 20 }).keys()].map((index) => index + 1);
    expect(nearestRankPercentile(values, 95)).toBe(19);
    expect(nearestRankPercentile([7], 95)).toBe(7);
    expect(nearestRankPercentile([], 95)).toBeUndefined();
  });

  test('failure signature', () => {
    expect(failureSignature('Expected 3  items, got 12')).toBe('Expected # items, got #');
  });
});
