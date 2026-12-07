import { expect, test } from '../../src/fixtures/self-test-fixtures';

// Samples for the migration guide, page "API calls" (guide/concepts/api-calls.md).

test('call the API directly, without a browser page', async ({ request }) => {
  // #region request
  const productAnswer = await request.get('/api/products/local-03');
  expect(productAnswer.status()).toBe(200);
  expect(await productAnswer.json()).toMatchObject({ name: 'Bolt Cutters', price: 48.41 });
  // #endregion request
});

test('give the page a made-up answer', async ({ page }) => {
  // #region route
  await page.route('**/api/products', (route) =>
    route.fulfill({ json: { data: [{ id: 'made-up-01', name: 'Made-up Saw', price: 9.99 }] } }),
  );
  await page.goto('/');
  await expect(page.getByTestId('product-name')).toHaveText(['Made-up Saw']);
  // #endregion route
});
