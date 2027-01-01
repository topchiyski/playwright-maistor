import { expect } from '@playwright/test';

import { findProductInStock } from '../../src/api/product-stock';
import { Given, Then, When } from './business-flow-fixtures';

// Steps for a guest in the shop. Each step is a thin call into the page objects in src/pages.

Given('a guest is on the home page', async ({ homePage }) => {
  await homePage.open();
  await expect(homePage.productNames.first()).toBeVisible();
});

When('they search for {string}', async ({ homePage }, searchWord: string) => {
  await homePage.searchFor(searchWord);
});

Then('every product shown has {string} in its name', async ({ homePage }, searchWord: string) => {
  await expect(homePage.productNames.first()).toContainText(searchWord);
  const names = await homePage.productNames.allTextContents();
  expect(names.length).toBeGreaterThan(0);
  for (const name of names) {
    expect(name).toContain(searchWord);
  }
});

When('they open the first product in stock', async ({ homePage, apiClient }) => {
  const product = await findProductInStock(apiClient, await homePage.inStockProductIds());
  await homePage.openProduct(product.name);
});

When('they add {int} of it to the cart', async ({ productPage }, quantity: number) => {
  await productPage.addToCart(quantity);
});

Then('the shop confirms the product was added', async ({ productPage }) => {
  await expect(productPage.addedToCartMessage.first()).toBeVisible();
});

Then('the cart badge shows {int}', async ({ productPage }, quantity: number) => {
  await expect(productPage.navigation.cartQuantity).toHaveText(String(quantity));
});
