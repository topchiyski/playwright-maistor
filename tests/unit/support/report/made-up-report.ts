/**
 * Builds made-up Playwright JSON reports for the report's unit tests. The shape follows Playwright's
 * JSONReport type; only the fields the custom report reads are filled.
 */

export interface MadeUpAttempt {
  readonly status: 'passed' | 'failed' | 'timedOut' | 'skipped';
  readonly durationMilliseconds: number;
  readonly errorMessage?: string;
}

export interface MadeUpTest {
  readonly title: string;
  readonly projectName?: string;
  readonly tags?: readonly string[];
  readonly status: 'expected' | 'unexpected' | 'flaky' | 'skipped';
  readonly attempts: readonly MadeUpAttempt[];
  readonly file?: string;
}

function attemptRecord(attempt: MadeUpAttempt, retry: number): Record<string, unknown> {
  return {
    workerIndex: 0,
    parallelIndex: 0,
    status: attempt.status,
    duration: attempt.durationMilliseconds,
    error: attempt.errorMessage === undefined ? undefined : { message: attempt.errorMessage },
    errors: [],
    stdout: [],
    stderr: [],
    retry,
    startTime: '2026-12-06T03:17:00.000Z',
    attachments: [],
    annotations: [],
  };
}

/** One file suite holding one describe suite with the given tests. */
export function madeUpReport(tests: readonly MadeUpTest[], durationMilliseconds = 60_000): Record<string, unknown> {
  return {
    config: {},
    errors: [],
    stats: { startTime: '2026-12-06T03:17:00.000Z', duration: durationMilliseconds, expected: 0, unexpected: 0, flaky: 0, skipped: 0 },
    suites: [
      {
        title: 'shop.spec.ts',
        file: 'shop.spec.ts',
        line: 0,
        column: 0,
        specs: [],
        suites: [
          {
            title: 'shop',
            file: 'shop.spec.ts',
            line: 1,
            column: 1,
            specs: tests.map((test, index) => ({
              title: test.title,
              ok: test.status !== 'unexpected',
              tags: test.tags ?? [],
              id: `spec-${String(index)}`,
              file: test.file ?? 'shop.spec.ts',
              line: index + 2,
              column: 3,
              tests: [
                {
                  timeout: 30_000,
                  annotations: [],
                  expectedStatus: 'passed',
                  projectName: test.projectName ?? 'sample-chromium',
                  projectId: test.projectName ?? 'sample-chromium',
                  status: test.status,
                  results: test.attempts.map((attempt, retry) => attemptRecord(attempt, retry)),
                },
              ],
            })),
          },
        ],
      },
    ],
  };
}
