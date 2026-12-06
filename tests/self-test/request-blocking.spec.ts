import { blockThirdPartyRequests, guardAgainstDomains } from '../../src/network/request-blocking';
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

  test('a named site service goes through, and the other third-party hosts stay blocked', async ({ browser }) => {
    // A fresh context with one planted host named as a site service. A handler registered before the
    // blocker runs after it and answers the service request locally, so nothing leaves the machine.
    const serviceHost = 'images.example.org';
    const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4173' });
    let servedRequests = 0;
    await context.route(
      (address) => address.hostname === serviceHost,
      async (route) => {
        servedRequests += 1;
        await route.fulfill({ status: 204 });
      },
    );
    const blocked = await blockThirdPartyRequests(context, [selfTestDomain], [serviceHost]);
    const page = await context.newPage();

    await page.goto('/tracker-page');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect.poll(() => servedRequests).toBeGreaterThanOrEqual(1);
    await expect.poll(() => blocked.hosts).toContain('tracker.example.net');
    expect(blocked.hosts).not.toContain(serviceHost);
    await context.close();
  });
});
