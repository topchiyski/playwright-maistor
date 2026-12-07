import { expect, test } from '../../src/fixtures/self-test-fixtures';

// Samples for the migration guide, page "Assertions" (guide/concepts/assertions.md).

test('web-first assertions retry until the page agrees', async ({ page }) => {
  await page.goto('/product/local-02');
  // #region web-first
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByRole('alert')).toHaveText('Product added to shopping cart.');
  await expect(page.getByTestId('cart-quantity')).toHaveText('1');
  // #endregion web-first
});

test('soft assertions report every difference before the test fails', async ({ page }) => {
  await page.goto('/product/local-02');
  // #region soft
  await expect.soft(page.getByTestId('product-name')).toHaveText('Claw Hammer');
  await expect.soft(page.getByTestId('unit-price')).toHaveText('13.41');
  // #endregion soft
});

test('poll a value that is not on the page', async ({ page }) => {
  await page.goto('/product/local-01');
  // #region poll
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('self-test-cart'))).toContain('local-01');
  // #endregion poll
});
