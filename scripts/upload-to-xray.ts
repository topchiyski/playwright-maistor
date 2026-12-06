/**
 * Uploads the run's results to Xray Cloud, when its settings are present (names in .env.example).
 * Without them it prints one line saying it was skipped, and succeeds. See docs/xray.md.
 *
 * Run after the tests: npx jiti scripts/upload-to-xray.ts
 */
import { existsSync, readFileSync } from 'node:fs';

import { uploadRunResults } from '../src/xray/upload-results';
import { XrayClient } from '../src/xray/xray-client';
import { readXraySettings } from '../src/xray/xray-settings';

// A local .env file is optional, as for the tests; CI sets real environment variables instead.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const uploadSwitch = readXraySettings(process.env);
if (uploadSwitch.kind === 'off') {
  console.log(`Xray upload skipped: ${uploadSwitch.reason}.`);
} else {
  await uploadRunResults(uploadSwitch.settings, {
    client: new XrayClient(uploadSwitch.settings.baseAddress),
    readResultFile: (filePath) => (existsSync(filePath) ? readFileSync(filePath, 'utf8') : undefined),
    log: (line) => {
      console.log(line);
    },
  });
}
