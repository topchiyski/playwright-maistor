import path from 'node:path';

/** Where each unit test file writes its count of attempted network calls. Inside .vitest/, which git ignores. */
export const networkGuardFolder = path.resolve('.vitest', 'network-guard');
