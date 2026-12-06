import { expect, test } from '../../src/fixtures/sample-fixtures';

// The starting point for the Playwright Test Agents (docs/ai-agents.md): the shop's home page, with the
// same fixtures and third party blocking as every sample test. Plans name this file as their seed.
// It also runs in the sample suite, so a broken starting point shows up in the nightly run.
test.describe('seed for the test agents', { tag: '@ui' }, () => {
  test('the home page is open and shows products', async ({ homePage }) => {
    await homePage.open();

    await expect(homePage.productNames.first()).toBeVisible();
  });
});
