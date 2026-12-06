import { readRecord, readString, ResponseShapeError } from '../api/response-reader';

/**
 * The mutation score from StrykerJS's JSON report (the mutation testing report schema), and the badge
 * file a README badge reads. The score is detected mutants over valid mutants:
 * (Killed + Timeout) / (Killed + Timeout + Survived + NoCoverage), in percent, rounded to one decimal.
 * Mutants that did not compile, crashed the runner or were ignored are not valid and are left out.
 */

export interface MutantCounts {
  readonly killed: number;
  readonly timedOut: number;
  readonly survived: number;
  readonly noCoverage: number;
  readonly notValid: number;
}

export interface ShieldsBadge {
  readonly schemaVersion: 1;
  readonly label: string;
  readonly message: string;
  readonly color: string;
}

export function countMutants(report: unknown): MutantCounts {
  const root = readRecord(report, 'mutationReport');
  const files = readRecord(root['files'], 'mutationReport.files');
  const counts = { killed: 0, timedOut: 0, survived: 0, noCoverage: 0, notValid: 0 };
  for (const [fileName, fileValue] of Object.entries(files)) {
    const file = readRecord(fileValue, `mutationReport.files["${fileName}"]`);
    const mutants = file['mutants'];
    if (!Array.isArray(mutants)) {
      throw new ResponseShapeError(`mutationReport.files["${fileName}"].mutants must be an array.`);
    }
    mutants.forEach((mutantValue: unknown, index) => {
      const status = readString(readRecord(mutantValue, `mutants[${String(index)}]`), 'status', `mutants[${String(index)}]`);
      switch (status) {
        case 'Killed': { counts.killed++; break; }
        case 'Timeout': { counts.timedOut++; break; }
        case 'Survived': { counts.survived++; break; }
        case 'NoCoverage': { counts.noCoverage++; break; }
        default: { counts.notValid++; }
      }
    });
  }
  return counts;
}

/** Undefined when there is no valid mutant. */
export function mutationScorePercent(counts: MutantCounts): number | undefined {
  const detected = counts.killed + counts.timedOut;
  const valid = detected + counts.survived + counts.noCoverage;
  return valid === 0 ? undefined : Math.round((detected / valid) * 1000) / 10;
}

/** A badge for shields.io's endpoint format, coloured by the thresholds in stryker.config.json. */
export function mutationBadge(scorePercent: number | undefined, highThreshold: number, lowThreshold: number): ShieldsBadge {
  if (scorePercent === undefined) {
    return { schemaVersion: 1, label: 'mutation score', message: 'not measured', color: 'lightgrey' };
  }
  const color = scorePercent >= highThreshold ? 'brightgreen' : scorePercent >= lowThreshold ? 'orange' : 'red';
  return { schemaVersion: 1, label: 'mutation score', message: `${scorePercent.toFixed(1)}%`, color };
}
