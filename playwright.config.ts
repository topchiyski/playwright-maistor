import { existsSync } from 'node:fs';

import { defineConfig, devices, type ReporterDescription } from '@playwright/test';

import { readConfiguration } from './src/configuration/framework-configuration';

// A local .env file is optional; CI sets real environment variables instead.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

// Checked at start: a malformed variable stops the run here, with a plain message.
const configuration = readConfiguration(process.env);
const isContinuousIntegration = Boolean(process.env['CI']);
const selfTestAddress = 'http://127.0.0.1:4173';

const reporters: ReporterDescription[] = [
  isContinuousIntegration ? ['github'] : ['list'],
  // The title is shown at the top of every report, the published one included.
  ['html', { open: 'never', title: 'playwright-maistor test report. Visual checks run only in CI, on Linux.' }],
  ['junit', { outputFile: 'test-results/junit.xml' }],
  ['./src/reporters/request-guard-reporter.ts'],
];

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results/artifacts',
  forbidOnly: isContinuousIntegration,
  retries: isContinuousIntegration ? 1 : 0,
  reporter: reporters,
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{arg}-{projectName}-{platform}{ext}',
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.01 },
  },
  use: {
    testIdAttribute: 'data-test',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'self-test',
      testDir: './tests/self-test',
      fullyParallel: true,
      use: { ...devices['Desktop Chrome'], baseURL: selfTestAddress },
    },
    {
      name: 'sample-chromium',
      testDir: './tests/sample',
      fullyParallel: false,
      // A shared public site: some of its own script files can take about 30 seconds to arrive, and every
      // test starts with an empty cache. The budgets allow for that; see docs/decisions/0002-sample-site.md.
      timeout: 120_000,
      expect: { timeout: 15_000 },
      use: { ...devices['Desktop Chrome'], baseURL: configuration.siteAddress.toString() },
    },
  ],
  webServer: {
    command: 'node self-test-site/server.mts',
    url: `${selfTestAddress}/health`,
    reuseExistingServer: !isContinuousIntegration,
    timeout: 30_000,
  },
});
