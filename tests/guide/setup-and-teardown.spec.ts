import type { Page } from '@playwright/test';

import { test as base, expect } from '../../src/fixtures/self-test-fixtures';

// Samples for the migration guide, page "Setup and teardown" (guide/concepts/setup-and-teardown.md).
// The local shop accepts one made-up password, so the sample can sign in without any secret.

// #region fixture
interface SignedInFixtures {
  signedInPage: Page;
}

const test = base.extend<SignedInFixtures>({
  signedInPage: async ({ page }, use) => {
    // Setup: sign in, for this test only.
    await page.goto('/auth/login');
    await page.getByLabel('Email address').fill('guide-reader@example.com');
    await page.getByLabel('Password').fill('Correct-Password-1');
    await page.getByRole('button', { name: 'Login' }).click();
    await page.waitForURL('/account');
    await use(page);
    // Teardown: runs after the test, also when the test failed.
    await page.getByRole('link', { name: 'Sign out' }).click();
  },
});
// #endregion fixture

// #region use-fixture
test('a signed in customer sees their name', async ({ signedInPage }) => {
  await expect(signedInPage.getByRole('button', { name: 'guide-reader' })).toBeVisible();
});
// #endregion use-fixture
