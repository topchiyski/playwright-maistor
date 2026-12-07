/**
 * Writes the guide samples badge (site/guide/badge.json, a shields.io endpoint) from the run that checked
 * the guide before it is published: npx playwright test --project=guide-samples --project=guide-site.
 * Run: npx jiti scripts/write-guide-badge.ts [--results test-results/results.json] [--output site/guide/badge.json]
 * See docs/decisions/0019.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { guideSamplesBadge } from '../src/report/guide-badge';
import { readPlaywrightJsonReport } from '../src/report/run-results';
import { computeRunStatistics } from '../src/report/run-statistics';

const { values: commandLineOptions } = parseArgs({
  options: {
    results: { type: 'string', default: 'test-results/results.json' },
    output: { type: 'string', default: 'site/guide/badge.json' },
  },
});

const statistics = computeRunStatistics(readPlaywrightJsonReport(JSON.parse(readFileSync(commandLineOptions.results, 'utf8')) as unknown));
const badge = guideSamplesBadge(statistics);
writeFileSync(commandLineOptions.output, `${JSON.stringify(badge)}\n`);
console.log(`Guide samples badge: ${badge.message} (${badge.color}), written to ${commandLineOptions.output}.`);
