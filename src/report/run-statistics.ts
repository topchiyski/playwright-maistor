import type { OutcomeStatus, RunResults, TestOutcome } from './run-results';

/**
 * Every number on the custom report, computed from one run's results by the rules below. Nothing here
 * is written by hand: change a rule, and its unit test says what changed.
 *
 * Rules:
 * - A test is one test in one project: the same test in two browsers counts twice.
 * - Passed means passed on the first attempt. Flaky means it failed first and passed on a retry.
 * - The pass rate is (passed + flaky) / (tests that ran), in percent, rounded to one decimal. Skipped
 *   tests did not run and are left out. With no test run, the pass rate is undefined, never 100.
 * - A test's duration is the sum of all its attempts: what it cost the run, retries included.
 * - Median and 95th percentile use the tests that ran. The median of an even count is the mean of
 *   the two middle values; the 95th percentile uses the nearest rank method (rank = ceiling of 0.95 n).
 * - Failures are grouped by the first line of the error, with digits replaced by #, so "after 5000ms"
 *   and "after 3000ms" fall into one group.
 */

export interface StatusCounts {
  readonly tests: number;
  readonly passed: number;
  readonly failed: number;
  readonly flaky: number;
  readonly skipped: number;
  /** Undefined when no test ran. */
  readonly passRatePercent: number | undefined;
}

export interface NamedCounts extends StatusCounts {
  readonly name: string;
}

export interface TimedTest {
  readonly title: string;
  readonly projectName: string;
  readonly durationMilliseconds: number;
}

export interface FlakyTest {
  readonly title: string;
  readonly projectName: string;
  readonly attempts: number;
}

export interface FailureGroup {
  /** The first line of the error, digits replaced by #. */
  readonly signature: string;
  /** The first line of the first error in the group, as it was. */
  readonly example: string;
  readonly tests: readonly { readonly title: string; readonly projectName: string }[];
}

export interface RunStatistics {
  readonly startTime: string;
  readonly runDurationMilliseconds: number;
  readonly totals: StatusCounts;
  readonly byTag: readonly NamedCounts[];
  readonly byProject: readonly NamedCounts[];
  readonly byBrowser: readonly NamedCounts[];
  readonly flakyTests: readonly FlakyTest[];
  readonly durations: {
    readonly testTimeMilliseconds: number;
    readonly medianMilliseconds: number | undefined;
    readonly percentile95Milliseconds: number | undefined;
    readonly slowest: readonly TimedTest[];
  };
  readonly retries: {
    readonly testsRetried: number;
    readonly retryAttempts: number;
    /** Time spent in attempts that were later retried. */
    readonly retryCostMilliseconds: number;
  };
  readonly failureGroups: readonly FailureGroup[];
}

const slowestCount = 5;

function countStatuses(outcomes: readonly TestOutcome[]): StatusCounts {
  const count = (status: OutcomeStatus): number => outcomes.filter((outcome) => outcome.status === status).length;
  const passed = count('passed');
  const failed = count('failed');
  const flaky = count('flaky');
  const skipped = count('skipped');
  const testsThatRan = passed + failed + flaky;
  return {
    tests: outcomes.length,
    passed,
    failed,
    flaky,
    skipped,
    passRatePercent: testsThatRan === 0 ? undefined : Math.round(((passed + flaky) / testsThatRan) * 1000) / 10,
  };
}

function countByName(outcomes: readonly TestOutcome[], namesOf: (outcome: TestOutcome) => readonly string[]): NamedCounts[] {
  const groups = new Map<string, TestOutcome[]>();
  for (const outcome of outcomes) {
    for (const name of namesOf(outcome)) {
      const group = groups.get(name) ?? [];
      group.push(outcome);
      groups.set(name, group);
    }
  }
  return [...groups.entries()]
    .map(([name, group]) => ({ name, ...countStatuses(group) }))
    .sort((first, second) => first.name.localeCompare(second.name));
}

export function durationOf(outcome: TestOutcome): number {
  return outcome.attempts.reduce((total, attempt) => total + attempt.durationMilliseconds, 0);
}

/** The median of the values; undefined for none. */
export function median(values: readonly number[]): number | undefined {
  if (values.length === 0) {
    return undefined;
  }
  const sorted = [...values].sort((first, second) => first - second);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? 0) + upper) / 2;
}

/** The nearest rank percentile (rank = ceiling of p/100 times n); undefined for none. */
export function nearestRankPercentile(values: readonly number[], percentile: number): number | undefined {
  if (values.length === 0) {
    return undefined;
  }
  const sorted = [...values].sort((first, second) => first - second);
  const rank = Math.max(1, Math.ceil((percentile / 100) * sorted.length));
  return sorted[rank - 1];
}

/** The grouping key of an error line: digits replaced by #, spaces collapsed. */
export function failureSignature(errorLine: string): string {
  return errorLine.replaceAll(/\d+/g, '#').replaceAll(/\s+/g, ' ').trim();
}

function groupFailures(outcomes: readonly TestOutcome[]): FailureGroup[] {
  const groups = new Map<string, { example: string; tests: { title: string; projectName: string }[] }>();
  for (const outcome of outcomes) {
    if (outcome.status !== 'failed') {
      continue;
    }
    const lastError = [...outcome.attempts].reverse().find((attempt) => attempt.errorMessage !== undefined)?.errorMessage;
    const example = lastError ?? '(the test failed without an error message)';
    const signature = failureSignature(example);
    const group = groups.get(signature) ?? { example, tests: [] };
    group.tests.push({ title: outcome.title, projectName: outcome.projectName });
    groups.set(signature, group);
  }
  return [...groups.entries()]
    .map(([signature, group]) => ({ signature, example: group.example, tests: group.tests }))
    .sort((first, second) => second.tests.length - first.tests.length || first.signature.localeCompare(second.signature));
}

export function computeRunStatistics(results: RunResults): RunStatistics {
  const { outcomes } = results;
  const ranOutcomes = outcomes.filter((outcome) => outcome.status !== 'skipped');
  const ranDurations = ranOutcomes.map((outcome) => durationOf(outcome));

  const slowest = [...ranOutcomes]
    .map((outcome) => ({ title: outcome.title, projectName: outcome.projectName, durationMilliseconds: durationOf(outcome) }))
    .sort((first, second) => second.durationMilliseconds - first.durationMilliseconds || first.title.localeCompare(second.title))
    .slice(0, slowestCount);

  const retried = outcomes.filter((outcome) => outcome.attempts.length > 1);
  const retryAttempts = retried.reduce((total, outcome) => total + outcome.attempts.length - 1, 0);
  const retryCostMilliseconds = retried.reduce(
    (total, outcome) =>
      total + outcome.attempts.slice(0, -1).reduce((attemptTotal, attempt) => attemptTotal + attempt.durationMilliseconds, 0),
    0,
  );

  return {
    startTime: results.startTime,
    runDurationMilliseconds: results.durationMilliseconds,
    totals: countStatuses(outcomes),
    byTag: countByName(outcomes, (outcome) => outcome.tags),
    byProject: countByName(outcomes, (outcome) => [outcome.projectName]),
    byBrowser: countByName(outcomes, (outcome) => [outcome.browserName]),
    flakyTests: outcomes
      .filter((outcome) => outcome.status === 'flaky')
      .map((outcome) => ({ title: outcome.title, projectName: outcome.projectName, attempts: outcome.attempts.length })),
    durations: {
      testTimeMilliseconds: ranDurations.reduce((total, durationMilliseconds) => total + durationMilliseconds, 0),
      medianMilliseconds: median(ranDurations),
      percentile95Milliseconds: nearestRankPercentile(ranDurations, 95),
      slowest,
    },
    retries: { testsRetried: retried.length, retryAttempts, retryCostMilliseconds },
    failureGroups: groupFailures(outcomes),
  };
}
