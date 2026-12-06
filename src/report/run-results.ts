import { readArray, readNumber, readRecord, readString, ResponseShapeError, type JsonRecord } from '../api/response-reader';

/**
 * Reads the output of Playwright's JSON reporter into one flat list of tests. Every field the custom
 * report uses is checked here, so a changed report format fails with a named path, never with a
 * wrong number on the page.
 */

export type OutcomeStatus = 'passed' | 'failed' | 'flaky' | 'skipped';

/** One run of one test: the first attempt, or a retry. */
export interface Attempt {
  readonly retry: number;
  readonly status: string;
  readonly durationMilliseconds: number;
  /** The first line of the error, or undefined when the attempt did not fail. */
  readonly errorMessage: string | undefined;
}

/** One test in one project, with every attempt it took. */
export interface TestOutcome {
  readonly title: string;
  readonly file: string;
  readonly projectName: string;
  readonly browserName: string;
  readonly tags: readonly string[];
  readonly status: OutcomeStatus;
  readonly attempts: readonly Attempt[];
}

export interface RunResults {
  readonly startTime: string;
  readonly durationMilliseconds: number;
  readonly outcomes: readonly TestOutcome[];
}

const statusByPlaywrightStatus: Readonly<Record<string, OutcomeStatus>> = {
  expected: 'passed',
  unexpected: 'failed',
  flaky: 'flaky',
  skipped: 'skipped',
};

/** Playwright's colour codes in error text, written as the escape character plus `[` and digits. */
const colourCodePattern = new RegExp(String.raw`${String.fromCodePoint(27)}\[[0-9;]*m`, 'g');

/** The first line of an error message that has text, without colour codes. */
export function firstErrorLine(message: string): string {
  const lines = message.replaceAll(colourCodePattern, '').split('\n');
  return lines.map((line) => line.trim()).find((line) => line !== '') ?? '';
}

/** The browser behind a project, read from its name: sample-firefox runs Firefox. */
export function browserOfProject(projectName: string): string {
  const name = projectName.toLowerCase();
  if (name.includes('firefox')) {
    return 'Firefox';
  }
  if (name.includes('webkit')) {
    return 'WebKit';
  }
  return 'Chromium';
}

function readAttempt(value: unknown, path: string): Attempt {
  const attempt = readRecord(value, path);
  const error = attempt['error'];
  let errorMessage: string | undefined;
  if (error !== undefined && error !== null) {
    const errorRecord = readRecord(error, `${path}.error`);
    const message = errorRecord['message'];
    errorMessage = typeof message === 'string' ? firstErrorLine(message) : '(no message)';
  }
  return {
    retry: readNumber(attempt, 'retry', path),
    status: readString(attempt, 'status', path),
    durationMilliseconds: readNumber(attempt, 'duration', path),
    errorMessage,
  };
}

function readTags(spec: JsonRecord, path: string): string[] {
  return readArray(spec, 'tags', path).map((tag, index) => {
    if (typeof tag !== 'string') {
      throw new ResponseShapeError(`${path}.tags[${String(index)}] must be a string.`);
    }
    return tag.startsWith('@') ? tag : `@${tag}`;
  });
}

function collectOutcomes(suiteValue: unknown, path: string, titlePath: readonly string[] | undefined, outcomes: TestOutcome[]): void {
  const suite = readRecord(suiteValue, path);
  const suiteTitle = readString(suite, 'title', path);
  // The report's top level suites are files (titlePath is undefined there); their title is the file
  // path, which the page shows apart, so titles start at the first describe block.
  const titles = titlePath === undefined ? [] : suiteTitle === '' ? titlePath : [...titlePath, suiteTitle];

  readArray(suite, 'specs', path).forEach((specValue, specIndex) => {
    const specPath = `${path}.specs[${String(specIndex)}]`;
    const spec = readRecord(specValue, specPath);
    const title = [...titles, readString(spec, 'title', specPath)].join(' › ');
    const file = readString(spec, 'file', specPath);
    const tags = readTags(spec, specPath);

    readArray(spec, 'tests', specPath).forEach((testValue, testIndex) => {
      const testPath = `${specPath}.tests[${String(testIndex)}]`;
      const test = readRecord(testValue, testPath);
      const playwrightStatus = readString(test, 'status', testPath);
      const status = statusByPlaywrightStatus[playwrightStatus];
      if (status === undefined) {
        throw new ResponseShapeError(`${testPath}.status is "${playwrightStatus}", not a known test status.`);
      }
      const projectName = readString(test, 'projectName', testPath);
      const attempts = readArray(test, 'results', testPath).map((attempt, attemptIndex) =>
        readAttempt(attempt, `${testPath}.results[${String(attemptIndex)}]`),
      );
      outcomes.push({ title, file, projectName, browserName: browserOfProject(projectName), tags, status, attempts });
    });
  });

  const childSuites = suite['suites'];
  if (childSuites !== undefined) {
    readArray(suite, 'suites', path).forEach((child, childIndex) => {
      collectOutcomes(child, `${path}.suites[${String(childIndex)}]`, titles, outcomes);
    });
  }
}

/** Reads a parsed JSON report. Throws ResponseShapeError, naming the path, when a field is missing. */
export function readPlaywrightJsonReport(report: unknown): RunResults {
  const root = readRecord(report, 'report');
  const reportStatistics = readRecord(root['stats'], 'report.stats');
  const outcomes: TestOutcome[] = [];
  readArray(root, 'suites', 'report').forEach((suite, index) => {
    collectOutcomes(suite, `report.suites[${String(index)}]`, undefined, outcomes);
  });
  return {
    startTime: readString(reportStatistics, 'startTime', 'report.stats'),
    durationMilliseconds: readNumber(reportStatistics, 'duration', 'report.stats'),
    outcomes,
  };
}
