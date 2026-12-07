import { describe, expect, test } from 'vitest';

import { guideSamplesBadge } from '../../../src/report/guide-badge';
import { readPlaywrightJsonReport } from '../../../src/report/run-results';
import { computeRunStatistics, type RunStatistics } from '../../../src/report/run-statistics';
import { madeUpReport } from '../support/report/made-up-report';

const passedOnce = { status: 'passed', durationMilliseconds: 500 } as const;
const failedOnce = { status: 'failed', durationMilliseconds: 500, errorMessage: 'made-up failure' } as const;

function statisticsOf(sampleStatuses: readonly ('expected' | 'unexpected' | 'flaky')[], otherProjectTests = 1): RunStatistics {
  const samples = sampleStatuses.map((status, index) => ({
    title: `sample ${String(index)}`,
    projectName: 'guide-samples',
    tags: [],
    status,
    attempts: status === 'expected' ? [passedOnce] : status === 'unexpected' ? [failedOnce] : [failedOnce, passedOnce],
  }));
  const guideSiteTests = [...Array.from({ length: otherProjectTests }).keys()].map((index) => ({
    title: `page ${String(index)}`,
    projectName: 'guide-site',
    tags: [],
    status: 'unexpected' as const,
    attempts: [failedOnce],
  }));
  return computeRunStatistics(readPlaywrightJsonReport(madeUpReport([...samples, ...guideSiteTests])));
}

describe('the guide samples badge', () => {
  test('is green when every sample passed at the first try, counting the samples project only', () => {
    expect(guideSamplesBadge(statisticsOf(['expected', 'expected', 'expected']))).toEqual({
      schemaVersion: 1,
      label: 'guide samples',
      message: '3 of 3 pass',
      color: 'brightgreen',
    });
  });

  test('is orange when a sample passed only on a retry', () => {
    expect(guideSamplesBadge(statisticsOf(['expected', 'flaky']))).toMatchObject({ message: '2 of 2 pass', color: 'orange' });
  });

  test('is red when a sample failed, even beside a flaky one', () => {
    expect(guideSamplesBadge(statisticsOf(['expected', 'flaky', 'unexpected']))).toMatchObject({ message: '2 of 3 pass', color: 'red' });
  });

  test('says "not run" when the run had no guide samples', () => {
    expect(guideSamplesBadge(statisticsOf([], 2))).toEqual({ schemaVersion: 1, label: 'guide samples', message: 'not run', color: 'lightgrey' });
  });
});
