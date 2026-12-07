import { expect, test } from '../../src/fixtures/self-test-fixtures';

// Samples for the migration guide, page "Page objects" (guide/concepts/page-objects.md).
// The page object itself is the framework's own src/pages/login-page.ts, shown whole on the page.

test('the page object knows the page; the test decides what to check', async ({ loginPage, page }) => {
  // #region page-object-in-test
  await loginPage.open();
  await loginPage.signIn('guide-reader@example.com', 'Wrong-Password-1');
  await expect(page.getByTestId('login-error')).toHaveText('Invalid email or password');
  // #endregion page-object-in-test
});
