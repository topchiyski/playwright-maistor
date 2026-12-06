import { test as base } from '@playwright/test';

import { AccountPage } from '../pages/account-page';
import { CartPage } from '../pages/cart-page';
import { HomePage } from '../pages/home-page';
import { LoginPage } from '../pages/login-page';
import { ProductPage } from '../pages/product-page';

export interface PageObjects {
  homePage: HomePage;
  productPage: ProductPage;
  loginPage: LoginPage;
  accountPage: AccountPage;
  cartPage: CartPage;
}

/** Page objects as fixtures: a test asks for `homePage` and gets one bound to its own page. */
export const test = base.extend<PageObjects>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  productPage: async ({ page }, use) => {
    await use(new ProductPage(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  accountPage: async ({ page }, use) => {
    await use(new AccountPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
});
