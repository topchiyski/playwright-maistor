import { expect } from '@playwright/test';

import { PlaywrightTransport } from '../api/playwright-transport';
import { ToolshopApiClient, type Customer } from '../api/toolshop-api-client';
import { readConfiguration, type FrameworkConfiguration } from '../configuration/framework-configuration';
import { CustomerBuilder } from '../data/customer-builder';
import { blockThirdPartyRequests, type BlockedRequestLog } from '../network/request-blocking';
import { annotationTypes } from './annotation-types';
import { test as pageTest } from './page-fixtures';

/** A customer this test created through the API, with the password it was created with. */
export interface TestCustomer {
  readonly customer: Customer;
  readonly password: string;
}

interface SampleWorkerFixtures {
  configuration: FrameworkConfiguration;
  administratorToken: string | undefined;
}

interface SampleTestFixtures {
  apiClient: ToolshopApiClient;
  customerBuilder: CustomerBuilder;
  registeredCustomer: TestCustomer;
  blockedThirdPartyRequests: BlockedRequestLog;
}

/**
 * Fixtures for the sample suite against the public Toolshop site.
 * Every test gets third-party blocking for free, and `registeredCustomer` gives it a fresh account
 * that is deleted after the test, pass or fail.
 */
export const test = pageTest.extend<SampleTestFixtures, SampleWorkerFixtures>({
  configuration: [
    // eslint-disable-next-line no-empty-pattern -- Playwright requires an object pattern as the first argument, even when a fixture needs nothing.
    async ({}, use) => {
      await use(readConfiguration(process.env));
    },
    { scope: 'worker' },
  ],

  administratorToken: [
    async ({ configuration, playwright }, use) => {
      const administrator = configuration.administrator;
      if (administrator === undefined) {
        await use(undefined);
        return;
      }
      const requestContext = await playwright.request.newContext();
      const client = new ToolshopApiClient(new PlaywrightTransport(requestContext, configuration.apiAddress));
      await use(await client.logIn(administrator.email, administrator.password));
      await requestContext.dispose();
    },
    { scope: 'worker' },
  ],

  apiClient: async ({ configuration, playwright }, use) => {
    const requestContext = await playwright.request.newContext();
    await use(new ToolshopApiClient(new PlaywrightTransport(requestContext, configuration.apiAddress)));
    await requestContext.dispose();
  },

  // eslint-disable-next-line no-empty-pattern -- Playwright requires an object pattern as the first argument, even when a fixture needs nothing.
  customerBuilder: async ({}, use) => {
    await use(new CustomerBuilder());
  },

  registeredCustomer: async ({ apiClient, customerBuilder, administratorToken }, use, testInfo) => {
    const newCustomer = customerBuilder.build();
    const customer = await apiClient.registerCustomer(newCustomer);
    await use({ customer, password: newCustomer.password });
    if (administratorToken === undefined) {
      testInfo.annotations.push({
        type: annotationTypes.cleanupWarning,
        description: `Test account ${customer.email} was not deleted: TOOLSHOP_ADMIN_EMAIL and TOOLSHOP_ADMIN_PASSWORD are not set.`,
      });
      return;
    }
    await apiClient.deleteUser(customer.id, administratorToken);
  },

  blockedThirdPartyRequests: [
    async ({ context, configuration }, use, testInfo) => {
      const firstPartyDomains = [configuration.siteAddress.hostname, configuration.apiAddress.hostname];
      const log = await blockThirdPartyRequests(context, firstPartyDomains);
      await use(log);
      testInfo.annotations.push({
        type: annotationTypes.blockedThirdPartyRequests,
        description: `${String(log.count)} ${log.hosts.join(' ')}`.trim(),
      });
    },
    { auto: true },
  ],
});

export { expect };
