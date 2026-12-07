import { expect, test } from '../../src/fixtures/self-test-fixtures';

// Samples for the migration guide, page "Running in parallel" (guide/concepts/running-in-parallel.md).

// #region parallel-file
// The tests in this file may run at the same time, each in its own worker process.
test.describe.configure({ mode: 'parallel' });
// #endregion parallel-file

// #region isolation
test('one test fills its cart', async ({ page }) => {
  await page.goto('/product/local-04');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByTestId('cart-quantity')).toHaveText('1');
});

test('another test starts with an empty cart, whatever ran before', async ({ page }) => {
  await page.goto('/');
  expect(await page.evaluate(() => localStorage.getItem('self-test-cart'))).toBeNull();
});
// #endregion isolation
