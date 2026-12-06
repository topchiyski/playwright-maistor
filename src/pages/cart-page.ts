import type { Locator, Page } from '@playwright/test';

import { NavigationBar } from './navigation-bar';

/** The cart, which the site shows as the first step of checkout. */
export class CartPage {
  public readonly navigation: NavigationBar;
  public readonly productTitles: Locator;
  public readonly quantities: Locator;
  public readonly cartTotal: Locator;
  readonly #page: Page;

  public constructor(page: Page) {
    this.#page = page;
    this.navigation = new NavigationBar(page);
    this.productTitles = page.getByTestId('product-title');
    this.quantities = page.getByTestId('product-quantity');
    this.cartTotal = page.getByTestId('cart-total');
  }

  public async open(): Promise<void> {
    await this.#page.goto('/checkout');
  }
}
