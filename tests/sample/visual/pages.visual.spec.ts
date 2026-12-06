import type { Locator, Page } from '@playwright/test';

import { expect, test } from '../../../src/fixtures/sample-fixtures';

// Visual checks of pages that rarely change. They run only in CI on Linux: fonts and rendering differ
// between operating systems, so a baseline made on one machine would not match another.
// Baselines are made by a manual nightly run with update_snapshots=missing; see docs/decisions/0006-visual-checks.md.

const isLinuxContinuousIntegration = process.platform === 'linux' && Boolean(process.env['CI']);

/** Widgets that float over every page and change on their own. */
function floatingWidgets(page: Page): Locator[] {
  return [page.getByTestId('chat-toggle'), page.getByTestId('live-activity-toggle')];
}

test.describe('page appearance', { tag: '@visual' }, () => {
  test.skip(!isLinuxContinuousIntegration, 'Visual checks run only in CI on Linux.');

  test('the sign in page', async ({ loginPage, page }) => {
    await loginPage.open();

    await expect(page).toHaveScreenshot('sign-in-page.png', { mask: floatingWidgets(page) });
  });

  test('a product page', async ({ apiClient, productPage, page }) => {
    const product = (await apiClient.searchProducts('Combination Pliers')).products.find(
      (item) => item.name === 'Combination Pliers',
    );
    expect(product, 'the Combination Pliers product').toBeDefined();
    if (product === undefined) {
      return;
    }

    await productPage.open(product.id);

    await expect(page).toHaveScreenshot('product-page.png', { mask: floatingWidgets(page) });
  });
});
