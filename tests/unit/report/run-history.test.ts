import { describe, expect, test } from 'vitest';

import {
  appendToHistory,
  computeTrends,
  maximumHistoryEntries,
  readHistory,
  summarizeRun,
  type HistoryEntry,
  type RunHistory,
} from '../../../src/report/run-history';
import { readPlaywrightJsonReport } from '../../../src/report/run-results';
import { computeRunStatistics } from '../../../src/report/run-statistics';
import { madeUpReport } from '../support/report/made-up-report';

function entry(day: number, trigger: HistoryEntry['trigger'], passed: number, failed: number): HistoryEntry {
  return {
    startTime: `2026-12-${String(day).padStart(2, '0')}T03:17:00.000Z`,
    trigger,
    commit: 'abc1234',
    tests: passed + failed,
    passed,
    failed,
    flaky: 0,
    skipped: 0,
    runDurationMilliseconds: 60_000 + day * 1000,
  };
}

describe('reading the published history', () => {
  test('a missing history starts a new one and says so', () => {
    const result = readHistory(undefined);
    expect(result.history.entries).toEqual([]);
    expect(result.notice).toBe('No earlier history was published, so this run starts a new one.');
  });

  test('a broken history starts a new one and says why', () => {
    const result = readHistory('{"formatVersion": 1, "entries": [{"startTime": 5}]}');
    expect(result.history.entries).toEqual([]);
    expect(result.notice).toContain('could not be read (history.entries[0].startTime must be a string');
  });

  test('text that is not JSON starts a new one', () => {
    expect(readHistory('<html>Not found</html>').notice).toContain('could not be read');
  });

  test('a good history is read as it was written', () => {
    const history: RunHistory = { formatVersion: 1, entries: [entry(1, 'nightly', 10, 0)] };
    expect(readHistory(JSON.stringify(history))).toEqual({ history, notice: undefined });
  });
});

describe('adding a run', () => {
  test('summarizes the run with its trigger and commit', () => {
    const statistics = computeRunStatistics(
      readPlaywrightJsonReport(madeUpReport([{ title: 'one', status: 'expected', attempts: [{ status: 'passed', durationMilliseconds: 10 }] }])),
    );
    expect(summarizeRun(statistics, 'on demand', 'def5678')).toEqual({
      startTime: '2026-12-06T03:17:00.000Z',
      trigger: 'on demand',
      commit: 'def5678',
      tests: 1,
      passed: 1,
      failed: 0,
      flaky: 0,
      skipped: 0,
      runDurationMilliseconds: 60_000,
    });
  });

  test('keeps entries oldest first and only the latest ones', () => {
    let history: RunHistory = { formatVersion: 1, entries: [] };
    for (let day = 1; day <= maximumHistoryEntries + 2; day++) {
      history = appendToHistory(history, { ...entry(1, 'nightly', 1, 0), startTime: `2027-01-01T00:00:${String(day).padStart(3, '0')}` });
    }
    expect(history.entries).toHaveLength(maximumHistoryEntries);
    expect(history.entries[0]?.startTime).toBe('2027-01-01T00:00:003');
  });
});

describe('trends', () => {
  test('count nightly runs only', () => {
    const trends = computeTrends({ formatVersion: 1, entries: [entry(1, 'nightly', 9, 1), entry(2, 'on demand', 0, 10), entry(3, 'nightly', 10, 0)] });
    expect(trends.nightlyRuns).toBe(2);
    expect(trends.points.map((point) => point.passRatePercent)).toEqual([90, 100]);
  });

  test('are not drawn from a single run, and carry their run count below seven runs', () => {
    const one = computeTrends({ formatVersion: 1, entries: [entry(1, 'nightly', 10, 0)] });
    expect(one.canDraw).toBe(false);
    expect(one.caution).toBe('based on 1 run so far');

    const six = computeTrends({ formatVersion: 1, entries: [1, 2, 3, 4, 5, 6].map((day) => entry(day, 'nightly', 10, 0)) });
    expect(six.canDraw).toBe(true);
    expect(six.caution).toBe('based on 6 runs so far');

    const seven = computeTrends({ formatVersion: 1, entries: [1, 2, 3, 4, 5, 6, 7].map((day) => entry(day, 'nightly', 10, 0)) });
    expect(seven.caution).toBeUndefined();
  });
});
