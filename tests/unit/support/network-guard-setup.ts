import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { afterAll, vi } from 'vitest';

import { networkGuardFolder } from './network-guard-folder';

// Runs before every unit test file. Any real network call fails at once and is counted.
let attemptedNetworkCalls = 0;

vi.stubGlobal('fetch', (input: unknown) => {
  attemptedNetworkCalls += 1;
  const address = input instanceof Request ? input.url : String(input);
  return Promise.reject(new Error(`Unit tests must not use the network. Attempted: ${address}. Use the fake transport.`));
});

afterAll(() => {
  mkdirSync(networkGuardFolder, { recursive: true });
  writeFileSync(path.join(networkGuardFolder, `${randomUUID()}.json`), JSON.stringify({ attemptedNetworkCalls }));
});
