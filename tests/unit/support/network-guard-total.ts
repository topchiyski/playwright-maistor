import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';

import { networkGuardFolder } from './network-guard-folder';

/** Vitest global setup: clears the counts before the run; the returned teardown adds them up after it. */
export default function setup(): () => void {
  rmSync(networkGuardFolder, { recursive: true, force: true });
  mkdirSync(networkGuardFolder, { recursive: true });

  return () => {
    let total = 0;
    const files = readdirSync(networkGuardFolder);
    for (const fileName of files) {
      const content: unknown = JSON.parse(readFileSync(path.join(networkGuardFolder, fileName), 'utf8'));
      if (typeof content === 'object' && content !== null && 'attemptedNetworkCalls' in content) {
        total += Number(content.attemptedNetworkCalls);
      }
    }
    console.log(`Network guard: ${String(total)} real network calls attempted by unit tests in ${String(files.length)} files.`);
    if (total !== 0) {
      throw new Error(`Unit tests attempted ${String(total)} real network calls. Expected 0.`);
    }
  };
}
