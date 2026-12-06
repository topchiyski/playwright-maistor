import { readArray, readNumber, readRecord, readString, ResponseShapeError } from '../api/response-reader';
import type { RunStatistics } from './run-statistics';

/**
 * The history of runs, kept on the published site, never in the repository. Each nightly run reads
 * the published file, appends its own summary and publishes it again (docs/decisions/0010).
 *
 * Rules:
 * - Each entry says how the run started: "nightly" (the schedule) or "on demand" (by hand).
 * - Trends count nightly runs only, so a burst of runs by hand on one day does not bend them.
 * - A trend is drawn from two nightly runs up. Below seven it says "based on n runs so far".
 * - A missing or unreadable history starts a new one, and the page says which and why.
 * - The file keeps the latest 90 entries.
 */

export type RunTrigger = 'nightly' | 'on demand';

export interface HistoryEntry {
  readonly startTime: string;
  readonly trigger: RunTrigger;
  readonly commit: string;
  readonly tests: number;
  readonly passed: number;
  readonly failed: number;
  readonly flaky: number;
  readonly skipped: number;
  readonly runDurationMilliseconds: number;
}

export interface RunHistory {
  readonly formatVersion: 1;
  readonly entries: readonly HistoryEntry[];
}

export interface HistoryReadResult {
  readonly history: RunHistory;
  /** Set when the history had to start again, in words for the page. */
  readonly notice: string | undefined;
}

export const maximumHistoryEntries = 90;
export const minimumRunsForTrend = 2;
export const runsBeforeTrendIsSettled = 7;

const emptyHistory: RunHistory = { formatVersion: 1, entries: [] };

function readTrigger(value: string, path: string): RunTrigger {
  if (value === 'nightly' || value === 'on demand') {
    return value;
  }
  throw new ResponseShapeError(`${path}.trigger is "${value}", not "nightly" or "on demand".`);
}

function readEntry(value: unknown, path: string): HistoryEntry {
  const entry = readRecord(value, path);
  return {
    startTime: readString(entry, 'startTime', path),
    trigger: readTrigger(readString(entry, 'trigger', path), path),
    commit: readString(entry, 'commit', path),
    tests: readNumber(entry, 'tests', path),
    passed: readNumber(entry, 'passed', path),
    failed: readNumber(entry, 'failed', path),
    flaky: readNumber(entry, 'flaky', path),
    skipped: readNumber(entry, 'skipped', path),
    runDurationMilliseconds: readNumber(entry, 'runDurationMilliseconds', path),
  };
}

/** Reads the published history. `text` is undefined when the site had no history file. */
export function readHistory(text: string | undefined): HistoryReadResult {
  if (text === undefined) {
    return { history: emptyHistory, notice: 'No earlier history was published, so this run starts a new one.' };
  }
  try {
    const root = readRecord(JSON.parse(text) as unknown, 'history');
    if (root['formatVersion'] !== 1) {
      throw new ResponseShapeError('history.formatVersion must be 1.');
    }
    const entries = readArray(root, 'entries', 'history').map((entry, index) => readEntry(entry, `history.entries[${String(index)}]`));
    return { history: { formatVersion: 1, entries }, notice: undefined };
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : 'unknown reason';
    return { history: emptyHistory, notice: `The published history could not be read (${reason}), so this run starts a new one.` };
  }
}

export function summarizeRun(statistics: RunStatistics, trigger: RunTrigger, commit: string): HistoryEntry {
  const { totals } = statistics;
  return {
    startTime: statistics.startTime,
    trigger,
    commit,
    tests: totals.tests,
    passed: totals.passed,
    failed: totals.failed,
    flaky: totals.flaky,
    skipped: totals.skipped,
    runDurationMilliseconds: statistics.runDurationMilliseconds,
  };
}

/** Adds the entry, oldest first, and keeps the latest `maximumHistoryEntries`. */
export function appendToHistory(history: RunHistory, entry: HistoryEntry): RunHistory {
  const entries = [...history.entries, entry].sort((first, second) => first.startTime.localeCompare(second.startTime));
  return { formatVersion: 1, entries: entries.slice(-maximumHistoryEntries) };
}

export interface TrendPoint {
  readonly startTime: string;
  readonly passRatePercent: number | undefined;
  readonly flaky: number;
  readonly runDurationMilliseconds: number;
}

export interface Trends {
  readonly nightlyRuns: number;
  readonly canDraw: boolean;
  /** "based on n runs so far" below seven runs, otherwise undefined. */
  readonly caution: string | undefined;
  readonly points: readonly TrendPoint[];
}

function passRateOf(entry: HistoryEntry): number | undefined {
  const testsThatRan = entry.passed + entry.failed + entry.flaky;
  return testsThatRan === 0 ? undefined : Math.round(((entry.passed + entry.flaky) / testsThatRan) * 1000) / 10;
}

export function computeTrends(history: RunHistory): Trends {
  const nightly = history.entries.filter((entry) => entry.trigger === 'nightly');
  const count = nightly.length;
  return {
    nightlyRuns: count,
    canDraw: count >= minimumRunsForTrend,
    caution: count < runsBeforeTrendIsSettled ? `based on ${String(count)} ${count === 1 ? 'run' : 'runs'} so far` : undefined,
    points: nightly.map((entry) => ({
      startTime: entry.startTime,
      passRatePercent: passRateOf(entry),
      flaky: entry.flaky,
      runDurationMilliseconds: entry.runDurationMilliseconds,
    })),
  };
}
