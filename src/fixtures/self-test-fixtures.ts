import { expect } from '@playwright/test';

import { blockThirdPartyRequests, guardAgainstDomains, type BlockedRequestLog } from '../network/request-blocking';
import { annotationTypes, publicSampleDomain } from './annotation-types';
import { test as pageTest } from './page-fixtures';

interface SelfTestFixtures {
  blockedThirdPartyRequests: BlockedRequestLog;
  publicSiteGuard: BlockedRequestLog;
}

/** The local self-test site's domain: the only first-party host in a self-test. */
export const selfTestDomain = '127.0.0.1';

/**
 * Fixtures for the framework's self-tests, which run against small local pages only.
 * `publicSiteGuard` is automatic: it aborts and counts any request to the public sample site,
 * and the request guard reporter adds the counts up. The expected total is zero.
 */
export const test = pageTest.extend<SelfTestFixtures>({
  blockedThirdPartyRequests: [
    async ({ context }, use) => {
      // The local pages use no site services, so none are allowed: every other host is blocked.
      await use(await blockThirdPartyRequests(context, [selfTestDomain], []));
    },
    { auto: true },
  ],

  publicSiteGuard: [
    async ({ context, blockedThirdPartyRequests }, use, testInfo) => {
      // Playwright runs the route registered last first. Depending on the blocker registers the guard
      // after it, so every request to the public site reaches the guard and is counted.
      const log = await guardAgainstDomains(context, [publicSampleDomain]);
      await use(log);
      testInfo.annotations.push(
        { type: annotationTypes.publicSiteRequests, description: String(log.count) },
        {
          type: annotationTypes.blockedThirdPartyRequests,
          description: `${String(blockedThirdPartyRequests.count)} ${blockedThirdPartyRequests.hosts.join(' ')}`.trim(),
        },
      );
    },
    { auto: true },
  ],
});

export { expect };
