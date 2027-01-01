import { expect, test } from '../../src/fixtures/self-test-fixtures';

// The page objects, tested against the local self-test shop. Same markup as the sample site, no network.

test.describe('page objects on the local shop', () => {
  test('the home page lists the products', { tag: '@smoke' }, async ({ homePage }) => {
    await homePage.open();

    await expect(homePage.productNames).toHaveText([
      'Combination Pliers',
      'Claw Hammer',
      'Bolt Cutters',
      'Long Nose Pliers',
    ]);
  });

  test('the home page gives the ids of the products it shows as in stock', async ({ homePage }) => {
    await homePage.open();

    expect(await homePage.inStockProductIds()).toEqual(['local-01', 'local-02', 'local-03', 'local-04']);
  });

  test('a search shows only the matching products', async ({ homePage }) => {
    await homePage.open();

    await homePage.searchFor('pliers');

    await expect(homePage.productNames).toHaveText(['Combination Pliers', 'Long Nose Pliers']);
  });

  test('a product card opens its product page', async ({ homePage, productPage, page }) => {
    await homePage.open();

    await homePage.openProduct('Bolt Cutters');

    await expect(page).toHaveURL(/\/product\/local-03$/);
    await expect(productPage.productName).toHaveText('Bolt Cutters');
    await expect(productPage.unitPrice).toHaveText('48.41');
  });

  test('adding to the cart updates the badge and the cart page', async ({ productPage, cartPage }) => {
    await productPage.open('local-01');

    await productPage.addToCart(2);

    await expect(productPage.addedToCartMessage).toBeVisible();
    await expect(productPage.navigation.cartQuantity).toHaveText('2');
    await cartPage.open();
    await expect(cartPage.productTitles).toHaveText(['Combination Pliers']);
    await expect(cartPage.quantities).toHaveValue('2');
    await expect(cartPage.cartTotal).toHaveText('$28.30');
  });

  test('signing in with the right password opens the account page', async ({ loginPage, accountPage, page }) => {
    await loginPage.open();

    await loginPage.signIn('ada@example.com', 'Correct-Password-1');

    await expect(page).toHaveURL(/\/account$/);
    await expect(accountPage.heading).toBeVisible();
    await expect(accountPage.navigation.customerMenu).toHaveText('ada');
  });

  test('signing in with a wrong password stays on the sign in page', async ({ loginPage, page }) => {
    await loginPage.open();

    await loginPage.signIn('ada@example.com', 'Wrong-Password-1');

    await expect(page).toHaveURL(/\/auth\/login$/);
    await expect(page.getByTestId('login-error')).toBeVisible();
    await expect(loginPage.navigation.signInLink).toBeVisible();
  });
});
