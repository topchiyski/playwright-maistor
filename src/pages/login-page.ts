import type { Locator, Page } from '@playwright/test';

import { NavigationBar } from './navigation-bar';

/** The sign in page. */
export class LoginPage {
  public readonly navigation: NavigationBar;
  public readonly emailField: Locator;
  public readonly passwordField: Locator;
  public readonly signInButton: Locator;
  readonly #page: Page;

  public constructor(page: Page) {
    this.#page = page;
    this.navigation = new NavigationBar(page);
    this.emailField = page.getByTestId('email');
    this.passwordField = page.getByTestId('password');
    this.signInButton = page.getByTestId('login-submit');
  }

  public async open(): Promise<void> {
    await this.#page.goto('/auth/login');
    await this.emailField.waitFor();
  }

  public async signIn(email: string, password: string): Promise<void> {
    await this.emailField.fill(email);
    await this.passwordField.fill(password);
    await this.signInButton.click();
  }
}
