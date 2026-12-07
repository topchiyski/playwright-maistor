import { expect, test } from '../../src/fixtures/self-test-fixtures';

// Samples for the migration guide, page "Locating elements" (guide/concepts/locating-elements.md).
// The guide shows the parts between the region markers. They run against the local shop on every push.

test('find a form by what the user sees: labels and roles', async ({ page }) => {
  await page.goto('/auth/login');
  // #region by-role-and-label
  const emailField = page.getByLabel('Email address');
  const passwordField = page.getByLabel('Password');
  const signInButton = page.getByRole('button', { name: 'Login' });
  // #endregion by-role-and-label
  await expect(emailField).toBeEditable();
  await expect(passwordField).toHaveAttribute('type', 'password');
  await expect(signInButton).toBeEnabled();
});

test('find one product in a list, then a part of it', async ({ page }) => {
  await page.goto('/');
  // #region filter-a-list
  const clawHammer = page.getByRole('link').filter({ hasText: 'Claw Hammer' });
  await expect(clawHammer.getByTestId('product-price')).toHaveText('$13.41');
  // #endregion filter-a-list
});

test('fall back to a test id when the page gives nothing better', async ({ page }) => {
  await page.goto('/');
  // #region by-test-id
  // playwright.config.ts sets testIdAttribute to "data-test", the attribute this shop uses.
  await page.getByTestId('search-query').fill('pliers');
  // #endregion by-test-id
  await expect(page.getByTestId('search-query')).toHaveValue('pliers');
});
