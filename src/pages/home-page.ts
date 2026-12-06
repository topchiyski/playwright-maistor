import type { Locator, Page } from '@playwright/test';

import { NavigationBar } from './navigation-bar';

/** The shop's front page: the product grid and the search box. */
export class HomePage {
  public readonly navigation: NavigationBar;
  public readonly searchBox: Locator;
  public readonly searchButton: Locator;
  public readonly productCards: Locator;
  public readonly productNames: Locator;
  readonly #page: Page;

  public constructor(page: Page) {
    this.#page = page;
    this.navigation = new NavigationBar(page);
    this.searchBox = page.getByTestId('search-query');
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.productCards = page.locator('a[data-test^="product-"]');
    this.productNames = page.getByTestId('product-name');
  }

  public async open(): Promise<void> {
    await this.#page.goto('/');
    await this.productNames.first().waitFor();
  }

  /** Searches and waits for the search answer, so the grid shows the results when this returns. */
  public async searchFor(searchText: string): Promise<void> {
    await this.searchBox.fill(searchText);
    const searchAnswer = this.#page.waitForResponse((response) => response.url().includes('/products/search'));
    await this.searchButton.click();
    await searchAnswer;
  }

  public productCard(productName: string): Locator {
    return this.productCards.filter({
      has: this.#page.getByTestId('product-name').getByText(productName, { exact: true }),
    });
  }

  public async openProduct(productName: string): Promise<void> {
    await this.productCard(productName).click();
  }
}
