import { expect, test } from '../../../src/fixtures/sample-fixtures';

// Rewritten from the test agents' recorded example: the plan is specs/product-page.md, scenarios 1.1,
// 1.2 and 1.9. What changed from the generated draft, and why: docs/ai-agents.md.

test.describe('product page', { tag: '@ui' }, () => {
  test('a product page shows the name and price from its home page card, and add to cart is enabled', async ({
    homePage,
    productPage,
  }) => {
    await homePage.open();
    // A product out of stock has add to cart turned off, and the shop's stock changes, so pick one in stock.
    const firstCard = homePage.inStockProductCards.first();
    const productName = (await firstCard.getByTestId('product-name').textContent())?.trim() ?? '';
    const cardPrice = (await firstCard.getByTestId('product-price').textContent())?.trim() ?? '';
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
