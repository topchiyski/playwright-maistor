import type { ShieldsBadge } from './mutation-score';
import type { RunStatistics } from './run-statistics';

/** The Playwright project that runs the migration guide's samples (playwright.config.ts, docs/decisions/0019). */
export const guideSamplesProjectName = 'guide-samples';

/**
 * The README's badge for the guide's samples, from the run that checked the guide before it was published:
 * green when every sample passed at the first try, orange when one passed only on a retry, red when one failed.
 */
export function guideSamplesBadge(statistics: RunStatistics): ShieldsBadge {
  const label = 'guide samples';
  const guideSamplesCounts = statistics.byProject.find((project) => project.name === guideSamplesProjectName);
  if (guideSamplesCounts === undefined || guideSamplesCounts.tests === 0) {
    return { schemaVersion: 1, label, message: 'not run', color: 'lightgrey' };
  }
  const { passed, failed, flaky, tests } = guideSamplesCounts;
  const color = failed > 0 ? 'red' : flaky > 0 ? 'orange' : 'brightgreen';
  return { schemaVersion: 1, label, message: `${String(passed + flaky)} of ${String(tests)} pass`, color };
}
