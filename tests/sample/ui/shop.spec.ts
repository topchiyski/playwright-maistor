import { findProductInStock } from '../../../src/api/product-stock';
import { expect, test } from '../../../src/fixtures/sample-fixtures';

// User interface flows on the public sample site. Third-party trackers are blocked by an automatic fixture.

test.describe('shop user interface', { tag: '@ui' }, () => {
  test('the home page shows products with prices', { tag: '@smoke' }, async ({ homePage }) => {
    await homePage.open();

    await expect(homePage.productNames.first()).toBeVisible();
    const prices = await homePage.productCards.getByTestId('product-price').allTextContents();
    expect(prices.length).toBeGreaterThan(0);
    for (const price of prices) {
      expect(price.trim()).toMatch(/^\$\d+\.\d{2}$/);
    }
  });

  test('a search shows only matching products', async ({ homePage }) => {
    await homePage.open();

    await homePage.searchFor('Pliers');

    await expect(homePage.productNames.first()).toContainText('Pliers');
    const names = await homePage.productNames.allTextContents();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      expect(name).toContain('Pliers');
    }
  });

  // @local-only: on GitHub runners the site shows its security check on the cart page (docs/decisions/0002).
  test('a product added to the cart shows in the badge and the cart', { tag: '@local-only' }, async ({
    homePage,
    productPage,
    cartPage,
    apiClient,
  }) => {
    await homePage.open();
    const product = await findProductInStock(apiClient, await homePage.inStockProductIds());
    await homePage.openProduct(product.name);

    await productPage.addToCart(1);

    await expect(productPage.addedToCartMessage.first()).toBeVisible();
    await expect(productPage.navigation.cartQuantity).toHaveText('1');
    await cartPage.open();
    await expect(cartPage.productTitles).toHaveText([product.name]);
  });

  test('a wrong password keeps the visitor signed out', async ({ loginPage, page }) => {
    await loginPage.open();

    await loginPage.signIn('nobody@example.com', 'Wrong-Password-1');

    await expect(page).toHaveURL(/\/auth\/login$/);
    await expect(page.getByText('Invalid email or password')).toBeVisible();
  });
});
