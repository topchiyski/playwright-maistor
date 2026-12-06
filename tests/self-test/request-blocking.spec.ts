import { guardAgainstDomains } from '../../src/network/request-blocking';
import { expect, selfTestDomain, test } from '../../src/fixtures/self-test-fixtures';

// The network fixtures, tested on a local page that asks for a script and an image from two other hosts.
// The checks name the hosts this page asks for. A local ad blocker or antivirus may add requests of its
// own to every page, so the tests never assume that nothing else happened.

const plantedThirdPartyHosts = ['images.example.org', 'tracker.example.net'];

test.describe('request blocking', () => {
  test('third-party requests are aborted and counted', { tag: '@smoke' }, async ({ page, blockedThirdPartyRequests }) => {
    await page.goto('/tracker-page');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(blockedThirdPartyRequests.hosts).toEqual(expect.arrayContaining(plantedThirdPartyHosts));
    expect(blockedThirdPartyRequests.count).toBeGreaterThanOrEqual(plantedThirdPartyHosts.length);
  });

  test('first-party requests are never blocked', async ({ page, blockedThirdPartyRequests }) => {
    await page.goto('/');

    await expect(page.getByTestId('product-name').first()).toBeVisible();
    expect(blockedThirdPartyRequests.hosts).not.toContain(selfTestDomain);
  });

  test('a domain guard aborts and counts every request to its domains', async ({ browser }) => {
    // A fresh context, so this check does not touch the run's own guard count.
    const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4173' });
    const guard = await guardAgainstDomains(context, ['example.net', 'example.org']);
    const page = await context.newPage();

    await page.goto('/tracker-page');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect.poll(() => guard.hosts).toEqual(plantedThirdPartyHosts);
    expect(guard.count).toBe(2);
    await context.close();
  });
});
