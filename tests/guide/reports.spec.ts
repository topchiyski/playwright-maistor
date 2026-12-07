import { expect, test } from '../../src/fixtures/self-test-fixtures';

// Samples for the migration guide, page "Reports" (guide/concepts/reports.md).

test('steps, an attachment and a note show in the report', async ({ page }, testInfo) => {
  // #region steps
  await test.step('open the product page', async () => {
    await page.goto('/product/local-01');
  });
  await test.step('add one to the cart', async () => {
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByTestId('cart-quantity')).toHaveText('1');
  });
  // #endregion steps
  // #region attach
  const savedCartJson = await page.evaluate(() => localStorage.getItem('self-test-cart'));
  await testInfo.attach('cart', { body: savedCartJson ?? '[]', contentType: 'application/json' });
  testInfo.annotations.push({ type: 'note', description: 'Shown beside the test in the report.' });
  // #endregion attach
});
