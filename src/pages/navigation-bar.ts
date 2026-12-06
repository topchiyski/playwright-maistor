import type { Locator, Page } from '@playwright/test';

/** The top navigation, shared by every page. A component, not a page: pages hold one. */
export class NavigationBar {
  public readonly signInLink: Locator;
  public readonly customerMenu: Locator;
  public readonly signOutLink: Locator;
  public readonly cartLink: Locator;
  public readonly cartQuantity: Locator;

  public constructor(page: Page) {
    this.signInLink = page.getByRole('link', { name: 'Sign in' });
    this.customerMenu = page.getByTestId('nav-menu');
    this.signOutLink = page.getByRole('link', { name: 'Sign out' });
    this.cartLink = page.getByTestId('nav-cart');
    this.cartQuantity = page.getByTestId('cart-quantity');
  }

  public async signOut(): Promise<void> {
    await this.customerMenu.click();
    await this.signOutLink.click();
  }
}
