import { describe, expect, test } from 'vitest';

import { countMutants, mutationBadge, mutationScorePercent } from '../../../src/report/mutation-score';

const mutants = (...statuses: string[]): { mutants: { id: string; status: string }[] } => ({
  mutants: statuses.map((status, index) => ({ id: String(index), status })),
});

describe('mutation score', () => {
  test('counts detected and valid mutants across files', () => {
    const report = {
      schemaVersion: '2',
      files: {
        'src/a.ts': mutants('Killed', 'Killed', 'Survived', 'CompileError'),
        'src/b.ts': mutants('Timeout', 'NoCoverage', 'Ignored'),
      },
    };
    const counts = countMutants(report);
    expect(counts).toEqual({ killed: 2, timedOut: 1, survived: 1, noCoverage: 1, notValid: 2 });
    // (2 killed + 1 timed out) / (3 + 1 survived + 1 without coverage) = 60%.
    expect(mutationScorePercent(counts)).toBe(60);
  });

  test('has no score without valid mutants', () => {
    expect(mutationScorePercent(countMutants({ files: { 'src/a.ts': mutants('CompileError') } }))).toBeUndefined();
  });

  test('names the path when the report is broken', () => {
    expect(() => countMutants({ files: { 'src/a.ts': { mutants: 'none' } } })).toThrow('mutationReport.files["src/a.ts"].mutants must be an array.');
  });

  test('colours the badge by the thresholds', () => {
    expect(mutationBadge(85.25, 80, 60)).toEqual({ schemaVersion: 1, label: 'mutation score', message: '85.3%', color: 'brightgreen' });
    expect(mutationBadge(70, 80, 60).color).toBe('orange');
    expect(mutationBadge(40, 80, 60).color).toBe('red');
    expect(mutationBadge(undefined, 80, 60).message).toBe('not measured');
  });
});
