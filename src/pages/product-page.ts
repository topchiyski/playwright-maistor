import type { Locator, Page } from '@playwright/test';

import { NavigationBar } from './navigation-bar';

/** One product's page: name, price, quantity and the add to cart button. */
export class ProductPage {
  public readonly navigation: NavigationBar;
  public readonly productName: Locator;
  public readonly unitPrice: Locator;
  public readonly quantity: Locator;
  public readonly addToCartButton: Locator;
  public readonly addedToCartMessage: Locator;
  readonly #page: Page;

  public constructor(page: Page) {
    this.#page = page;
    this.navigation = new NavigationBar(page);
    this.productName = page.getByRole('heading', { level: 1 });
    this.unitPrice = page.getByTestId('unit-price');
    this.quantity = page.getByTestId('quantity');
    this.addToCartButton = page.getByRole('button', { name: 'Add to cart' });
    this.addedToCartMessage = page.getByRole('alert').filter({ hasText: 'Product added to shopping cart.' });
  }

  public async open(productId: string): Promise<void> {
    await this.#page.goto(`/product/${encodeURIComponent(productId)}`);
    await this.productName.waitFor();
  }

  public async addToCart(quantity = 1): Promise<void> {
    await this.quantity.fill(String(quantity));
    await this.addToCartButton.click();
    await this.addedToCartMessage.first().waitFor();
  }
}
