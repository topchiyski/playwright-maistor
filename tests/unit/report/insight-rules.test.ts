import { describe, expect, test } from 'vitest';

import { evaluateInsightRules, insightRules } from '../../../src/report/insight-rules';
import { computeTrends, type HistoryEntry } from '../../../src/report/run-history';
import { readPlaywrightJsonReport } from '../../../src/report/run-results';
import { computeRunStatistics } from '../../../src/report/run-statistics';
import { madeUpReport, type MadeUpTest } from '../support/report/made-up-report';

const noTrends = computeTrends({ formatVersion: 1, entries: [] });

function rulesThatFire(tests: readonly MadeUpTest[]): string[] {
  const statistics = computeRunStatistics(readPlaywrightJsonReport(madeUpReport(tests)));
  return evaluateInsightRules(statistics, noTrends).map((finding) => finding.rule);
}

const quickPass = (title: string, durationMilliseconds = 1000): MadeUpTest => ({
  title,
  status: 'expected',
  attempts: [{ status: 'passed', durationMilliseconds }],
});

describe('insight rules', () => {
  test('every rule has a unique name and a description', () => {
    const names = insightRules.map((rule) => rule.name);
    expect(new Set(names).size).toBe(names.length);
    for (const rule of insightRules) {
      expect(rule.description).not.toBe('');
    }
  });

  test('a clean run gives one takeaway and nothing else', () => {
    expect(rulesThatFire([quickPass('one'), quickPass('two'), quickPass('three')])).toEqual(['clean-run']);
  });

  test('an empty run says it proves nothing', () => {
    expect(rulesThatFire([])).toEqual(['nothing-ran']);
  });

  test('a flaky test gives an idea and the cost of its retry', () => {
    const fired = rulesThatFire([
      quickPass('one'),
      quickPass('two'),
      quickPass('three'),
      { title: 'flaky', status: 'flaky', attempts: [{ status: 'failed', durationMilliseconds: 900, errorMessage: 'boom' }, { status: 'passed', durationMilliseconds: 900 }] },
    ]);
    expect(fired).toEqual(['flaky-tests', 'retry-cost']);
  });

  test('two failures with one error point at one cause', () => {
    const failing = (title: string): MadeUpTest => ({ title, status: 'unexpected', attempts: [{ status: 'failed', durationMilliseconds: 1000, errorMessage: 'Site answered 500' }] });
    expect(rulesThatFire([quickPass('one'), failing('two'), failing('three')])).toContain('shared-failure-cause');
  });

  test('one test that takes most of the time, and a slow tail', () => {
    const fired = rulesThatFire([quickPass('one'), quickPass('two'), quickPass('three'), quickPass('slow', 20_000)]);
    expect(fired).toEqual(['clean-run', 'slow-tail', 'one-test-large-share']);
  });

  test('many skipped tests', () => {
    const skipped: MadeUpTest = { title: 'skipped', status: 'skipped', attempts: [] };
    expect(rulesThatFire([quickPass('one'), skipped, { ...skipped, title: 'also skipped' }])).toContain('many-skipped');
  });

  test('a gap between browsers', () => {
    const firefoxFailure: MadeUpTest = { title: 'one', projectName: 'sample-firefox', status: 'unexpected', attempts: [{ status: 'failed', durationMilliseconds: 1000, errorMessage: 'x' }] };
    expect(rulesThatFire([quickPass('one'), firefoxFailure])).toContain('browser-gap');
  });

  test('every finding shows the numbers it rests on', () => {
    const statistics = computeRunStatistics(
      readPlaywrightJsonReport(madeUpReport([quickPass('one'), { title: 'slow', status: 'expected', attempts: [{ status: 'passed', durationMilliseconds: 50_000 }] }])),
    );
    for (const finding of evaluateInsightRules(statistics, noTrends)) {
      expect(Object.keys(finding.evidence).length).toBeGreaterThan(0);
    }
  });
});

describe('trend rules', () => {
  const nightly = (day: number, passed: number, failed: number, seconds: number): HistoryEntry => ({
    startTime: `2026-12-${String(day).padStart(2, '0')}T03:17:00.000Z`,
    trigger: 'nightly',
    commit: 'abc1234',
    tests: passed + failed,
    passed,
    failed,
    flaky: 0,
    skipped: 0,
    runDurationMilliseconds: seconds * 1000,
  });
  const statistics = computeRunStatistics(readPlaywrightJsonReport(madeUpReport([quickPass('one')])));

  test('stay silent with one nightly run', () => {
    const findings = evaluateInsightRules(statistics, computeTrends({ formatVersion: 1, entries: [nightly(1, 9, 1, 60)] }));
    expect(findings.map((finding) => finding.rule)).toEqual(['clean-run']);
  });

  test('report a change in pass rate and run time, with the run count while it is small', () => {
    const trends = computeTrends({ formatVersion: 1, entries: [nightly(1, 9, 1, 60), nightly(2, 10, 0, 90)] });
    const findings = evaluateInsightRules(statistics, trends).filter((finding) => finding.rule !== 'clean-run');
    expect(findings.map((finding) => finding.text)).toEqual([
      'The nightly pass rate rose from 90% to 100%, based on 2 runs so far.',
      'The latest nightly run took 50% longer than the typical earlier one, based on 2 runs so far.',
    ]);
  });
});
