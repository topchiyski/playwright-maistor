import type { Locator, Page } from '@playwright/test';

import { NavigationBar } from './navigation-bar';

/** The customer's account overview, shown after sign in. */
export class AccountPage {
  public readonly navigation: NavigationBar;
  public readonly heading: Locator;

  public constructor(page: Page) {
    this.navigation = new NavigationBar(page);
    this.heading = page.getByRole('heading', { name: 'My account', level: 1 });
  }
}
