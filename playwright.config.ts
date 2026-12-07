import { existsSync } from 'node:fs';

import { defineConfig, devices, type ReporterDescription } from '@playwright/test';
import { cucumberReporter, defineBddProject } from 'playwright-bdd';

import { readConfiguration } from './src/configuration/framework-configuration';

// A local .env file is optional; CI sets real environment variables instead.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

// Checked at start: a malformed variable stops the run here, with a plain message.
const configuration = readConfiguration(process.env);
const isContinuousIntegration = Boolean(process.env['CI']);
const selfTestAddress = 'http://127.0.0.1:4173';

// A shared public site: some of its own script files can take about 30 seconds to arrive, and every
// test starts with an empty cache. The budgets allow for that; see docs/decisions/0002-sample-site.md.
const sampleProjectSettings = {
  testDir: './tests/sample',
  fullyParallel: false,
  timeout: 120_000,
  expect: { timeout: 15_000 },
};
const sampleSiteAddress = configuration.siteAddress.toString();

// The migration guide shows this list on its Reports page (guide/concepts/reports.md).
// #region guide-reporters
const reporters: ReporterDescription[] = [
  isContinuousIntegration ? ['github'] : ['list'],
  // The title is shown at the top of every report, the published one included.
  ['html', { open: 'never', title: 'playwright-maistor test report. Visual checks run only in CI, on Linux.' }],
  ['junit', { outputFile: 'test-results/junit.xml' }],
  // The custom report is computed from this file (docs/decisions/0010).
  ['json', { outputFile: 'test-results/results.json' }],
  // The business flows also in Cucumber's formats, which test management tools import (docs/decisions/0012).
  cucumberReporter('json', { outputFile: 'test-results/cucumber.json' }),
  cucumberReporter('junit', { outputFile: 'test-results/cucumber-junit.xml', suiteName: 'playwright-maistor business flows' }),
  ['./src/reporters/request-guard-reporter.ts'],
];
// #endregion guide-reporters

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
    // In CI a trace keeps page snapshots, network and console, but not the film strip of screenshots:
    // a test that waits out its timeout once made a 426 MB trace (docs/decisions/0007).
    trace: isContinuousIntegration ? { mode: 'on-first-retry', screenshots: false } : 'on-first-retry',
    screenshot: 'only-on-failure',
    // No videos in CI: the published site must stay under GitHub Pages' 1 GB (docs/decisions/0007).
    video: isContinuousIntegration ? 'off' : 'retain-on-failure',
  },
  projects: [
    {
      name: 'self-test',
      testDir: './tests/self-test',
      fullyParallel: true,
      use: { ...devices['Desktop Chrome'], baseURL: selfTestAddress },
    },
    // The migration guide's Playwright samples, against the same local shop (docs/decisions/0019).
    {
      name: 'guide-samples',
      testDir: './tests/guide',
      fullyParallel: true,
      use: { ...devices['Desktop Chrome'], baseURL: selfTestAddress },
    },
    // The built guide itself: every page answers, and passes the accessibility checker in light and dark.
    // Build it first with `npm run guide:build`; the local shop serves it from site/guide.
    {
      name: 'guide-site',
      testDir: './tests/guide-site',
      use: { ...devices['Desktop Chrome'], baseURL: selfTestAddress },
    },
    {
      name: 'sample-chromium',
      ...sampleProjectSettings,
      use: { ...devices['Desktop Chrome'], baseURL: sampleSiteAddress },
    },
    // The business flows: feature files in features/, run by playwright-bdd (docs/decisions/0009).
    // `npx bddgen` writes their test files into .features-gen/ before Playwright runs them.
    {
      ...sampleProjectSettings,
      ...defineBddProject({
        name: 'business-flows-chromium',
        features: 'features/**/*.feature',
        steps: 'features/steps/**/*.ts',
      }),
      use: { ...devices['Desktop Chrome'], baseURL: sampleSiteAddress },
    },
    // Visual checks run in Chromium only: one set of baselines to keep (docs/decisions/0006).
    {
      name: 'sample-firefox',
      ...sampleProjectSettings,
      testIgnore: '**/visual/**',
      use: { ...devices['Desktop Firefox'], baseURL: sampleSiteAddress },
    },
    {
      name: 'sample-webkit',
      ...sampleProjectSettings,
      testIgnore: '**/visual/**',
      use: { ...devices['Desktop Safari'], baseURL: sampleSiteAddress },
    },
  ],
  webServer: {
    command: 'node self-test-site/server.mts',
    url: `${selfTestAddress}/health`,
    reuseExistingServer: !isContinuousIntegration,
    timeout: 30_000,
  },
});
