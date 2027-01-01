import { findProductInStock } from '../../../src/api/product-stock';
import { expect, test } from '../../../src/fixtures/sample-fixtures';

// Rewritten from the test agents' recorded example: the plan is specs/product-page.md, scenarios 1.1,
// 1.2 and 1.9. What changed from the generated draft, and why: docs/ai-agents.md.

test.describe('product page', { tag: '@ui' }, () => {
  test('a product page shows the name and price from its home page card, and add to cart is enabled', async ({
    homePage,
    productPage,
    apiClient,
  }) => {
    await homePage.open();
    // A product out of stock has add to cart turned off, and the home page can lag behind, so ask the product itself.
    const product = await findProductInStock(apiClient, await homePage.inStockProductIds());
    const card = homePage.productCard(product.name);
    const productName = (await card.getByTestId('product-name').textContent())?.trim() ?? '';
    const cardPrice = (await card.getByTestId('product-price').textContent())?.trim() ?? '';
    expect(productName).not.toBe('');
    expect(cardPrice).not.toBe('');

    await homePage.openProduct(productName);

    await expect(productPage.productName).toHaveText(productName);
    // The card shows "$14.15"; on the product page the dollar sign sits outside the price element.
    await expect(productPage.unitPrice).toHaveText(cardPrice.replace(/^\$/, ''));
    await expect(productPage.addToCartButton).toBeVisible();
    await expect(productPage.addToCartButton).toBeEnabled();
  });
});
