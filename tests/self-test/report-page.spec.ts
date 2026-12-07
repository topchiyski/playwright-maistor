import { readFileSync } from 'node:fs';

import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test } from '../../src/fixtures/self-test-fixtures';
import { evaluateInsightRules } from '../../src/report/insight-rules';
import { renderLandingPage } from '../../src/report/landing-page';
import { renderReportPage } from '../../src/report/report-page';
import { computeTrends, type HistoryEntry } from '../../src/report/run-history';
import { readPlaywrightJsonReport } from '../../src/report/run-results';
import { computeRunStatistics } from '../../src/report/run-statistics';
import { madeUpReport } from '../unit/support/report/made-up-report';

// The custom report page in a real browser: keyboard paths, roles, and the accessibility checker in
// light and dark. The page is built from made-up results and served on the local address by a route,
// so nothing leaves the machine. See docs/decisions/0010 and 0011.

const themeStyles = readFileSync('src/report/theme.css', 'utf8');

const statistics = computeRunStatistics(
  readPlaywrightJsonReport(
    madeUpReport([
      { title: 'home page', tags: ['@smoke'], status: 'expected', attempts: [{ status: 'passed', durationMilliseconds: 1200 }] },
      {
        title: 'cart badge',
        tags: ['@ui'],
        status: 'flaky',
        attempts: [
          { status: 'failed', durationMilliseconds: 3000, errorMessage: 'Timeout 5000ms exceeded' },
          { status: 'passed', durationMilliseconds: 1500 },
        ],
      },
      { title: 'sign in', projectName: 'sample-webkit', tags: ['@ui'], status: 'unexpected', attempts: [{ status: 'failed', durationMilliseconds: 9000, errorMessage: 'Expected "Account"' }] },
      { title: 'visual', tags: ['@visual'], status: 'skipped', attempts: [] },
    ]),
  ),
);

const nightly = (day: number, passed: number, failed: number): HistoryEntry => ({
  startTime: `2026-12-0${String(day)}T03:17:00.000Z`,
  trigger: 'nightly',
  commit: 'abc1234',
  tests: passed + failed,
  passed,
  failed,
  flaky: 0,
  skipped: 0,
  runDurationMilliseconds: 40_000 + day * 2000,
});
const trends = computeTrends({ formatVersion: 1, entries: [nightly(1, 3, 1), nightly(2, 4, 0), nightly(3, 3, 1)] });

const reportPage = renderReportPage({
  statistics,
  trends,
  findings: evaluateInsightRules(statistics, trends),
  historyNotice: undefined,
  trigger: 'nightly',
  commit: '0123456789abcdef0123456789abcdef01234567',
  repositoryAddress: 'https://github.com/topchiyski/playwright-maistor',
  themeStyles,
});
// With the notice a too big site shows, so the accessibility checker reads that too.
const landingPage = renderLandingPage({
  statistics,
  mutationScorePercent: 82.5,
  repositoryAddress: 'https://github.com/topchiyski/playwright-maistor',
  themeStyles,
  tracesLeftOut: true,
});

const pageAddress = 'http://127.0.0.1:4173/report-under-test/';

async function openPage(page: Page, html: string): Promise<void> {
  await page.route(`${pageAddress}**`, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
  await page.goto(pageAddress);
}

async function accessibilityViolations(page: Page): Promise<string[]> {
  const axeResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return axeResults.violations.map((violation) => `${violation.id}: ${violation.help} (${String(violation.nodes.length)})`);
}

test.describe('the custom report page', { tag: '@report' }, () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`passes the accessibility checker in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await openPage(page, reportPage);

      expect(await accessibilityViolations(page)).toEqual([]);
    });
  }

  test('the skip link is the first stop, and a failure group opens from the keyboard', async ({ page }) => {
    await openPage(page, reportPage);

    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to the report' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);

    const failureGroup = page.locator('details').filter({ hasText: 'Expected "Account"' });
    await page.keyboard.press('Tab');
    await expect(failureGroup.locator('summary')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(failureGroup).toHaveAttribute('open', '');
    await expect(failureGroup.getByRole('listitem')).toHaveText('shop › sign in (sample-webkit)');
  });

  test('sections, tables and charts carry names a screen reader reads', async ({ page }) => {
    await openPage(page, reportPage);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Run report');
    await expect(page.getByRole('region', { name: 'This run at a glance' })).toMatchAriaSnapshot(`
      - heading "This run at a glance" [level=2]
      - img "1 passed, 1 flaky, 1 failed, 1 skipped"
    `);
    await expect(page.getByRole('table', { name: 'By browser' })).toBeVisible();
    await expect(page.getByRole('img', { name: /^Pass rate, 3 nightly runs/ })).toBeVisible();
    await expect(page.getByText('based on 3 runs so far', { exact: true })).toBeVisible();
  });

  test('every number on the page is tied to a metric name', async ({ page }) => {
    await openPage(page, reportPage);

    await expect(page.locator('[data-metric="totals.passRate"]').first()).toHaveText('66.7%');
    await expect(page.locator('[data-metric="browser.WebKit.failed"]')).toHaveText('1');
    await expect(page.locator('[data-metric="trends.nightlyRuns"]')).toHaveText('3');
  });
});

test.describe('the landing page', { tag: '@report' }, () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`passes the accessibility checker in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await openPage(page, landingPage);

      expect(await accessibilityViolations(page)).toEqual([]);
    });
  }

  test('links the standard report, the run report, the mutation report and the migration guide', async ({ page }) => {
    await openPage(page, landingPage);

    await expect(page.getByRole('link', { name: 'Open the standard report' })).toHaveAttribute('href', 'standard/');
    await expect(page.getByRole('link', { name: 'Open the run report' })).toHaveAttribute('href', 'custom/');
    await expect(page.getByRole('link', { name: 'Open the mutation report' })).toHaveAttribute('href', 'mutation/');
    await expect(page.getByRole('link', { name: 'Open the migration guide' })).toHaveAttribute('href', 'guide/');
  });
});
