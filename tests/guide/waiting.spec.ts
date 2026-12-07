import { expect, test } from '../../src/fixtures/self-test-fixtures';

// Samples for the migration guide, page "Waiting" (guide/concepts/waiting.md).

test('an action waits for its element on its own', async ({ page }) => {
  await page.goto('/');
  // #region actions-wait
  // The product list arrives from the API after the page loads, and no wait is written here:
  // click waits until the link is visible, stable, enabled and able to receive the click.
  await page.getByRole('link', { name: /Bolt Cutters/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bolt Cutters');
  // #endregion actions-wait
});

test('wait for the answer the next step depends on', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('product-name')).toHaveCount(4);
  // #region wait-for-response
  const searchAnswer = page.waitForResponse((response) => response.url().includes('/api/products/search'));
  await page.getByLabel('Search').fill('pliers');
  await page.getByRole('button', { name: 'Search' }).click();
  expect((await searchAnswer).ok()).toBe(true);
  await expect(page.getByTestId('product-name')).toHaveText(['Combination Pliers', 'Long Nose Pliers']);
  // #endregion wait-for-response
});
