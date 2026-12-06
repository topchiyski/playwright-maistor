import { expect, test } from '../../../src/fixtures/sample-fixtures';

// End to end: set up or read through the API, check through the user interface.

test.describe('API and user interface together', { tag: '@e2e' }, () => {
  // @local-only: on GitHub runners the site shows its security check on the account page (docs/decisions/0002).
  test('a customer created through the API can sign in through the UI', { tag: ['@smoke', '@local-only'] }, async ({
    registeredCustomer,
    loginPage,
    accountPage,
    page,
  }) => {
    const { customer, password } = registeredCustomer;
    await loginPage.open();

    await loginPage.signIn(customer.email, password);

    await expect(page).toHaveURL(/\/account$/);
    await expect(accountPage.heading).toBeVisible();
    await expect(accountPage.navigation.customerMenu).toHaveText(`${customer.firstName} ${customer.lastName}`);
  });

  test('the UI shows the same search results as the API', async ({ apiClient, homePage }) => {
    const apiNames = (await apiClient.searchProducts('hammer')).products.map((product) => product.name).sort();
    await homePage.open();

    await homePage.searchFor('hammer');

    await expect(homePage.productNames.first()).toBeVisible();
    const uiNames = (await homePage.productNames.allTextContents()).map((name) => name.trim()).sort();
    expect(uiNames).toEqual(apiNames);
  });

  test('a product page shows the price the API gives', async ({ apiClient, productPage }) => {
    const product = (await apiClient.listProducts(1)).products[0];
    expect(product).toBeDefined();
    if (product === undefined) {
      return;
    }

    await productPage.open(product.id);

    await expect(productPage.productName).toHaveText(product.name);
    await expect(productPage.unitPrice).toHaveText(product.price.toFixed(2));
  });
});
