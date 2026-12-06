import { expect } from '@playwright/test';

import { FetchTransport } from '../api/fetch-transport';
import { PlaywrightTransport } from '../api/playwright-transport';
import { ToolshopApiClient, type Customer } from '../api/toolshop-api-client';
import { readConfiguration, type FrameworkConfiguration } from '../configuration/framework-configuration';
import { CustomerBuilder } from '../data/customer-builder';
import { siteServiceHosts } from '../network/host-rules';
import { blockThirdPartyRequests, type BlockedRequestLog } from '../network/request-blocking';
import { annotationTypes } from './annotation-types';
import { test as pageTest } from './page-fixtures';

/** A customer this test created through the API, with the password it was created with. */
export interface TestCustomer {
  readonly customer: Customer;
  readonly password: string;
}

/** What the cleanup may do as administrator. The token stays inside; tests never see it. */
export interface AdministratorCleanup {
  deleteUser(userId: string): Promise<void>;
}

interface SampleWorkerFixtures {
  configuration: FrameworkConfiguration;
  administratorCleanup: AdministratorCleanup | undefined;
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

  // The administrator's sign in and the deletes go through Node.js fetch, not Playwright, so the
  // password and token are never recorded in a trace or a report (docs/decisions/0007).
  administratorCleanup: [
    async ({ configuration }, use) => {
      const administrator = configuration.administrator;
      if (administrator === undefined) {
        await use(undefined);
        return;
      }
      const client = new ToolshopApiClient(new FetchTransport(configuration.apiAddress));
      await use({
        // A fresh sign in for each delete: the token lasts 300 seconds, and a worker can run longer.
        deleteUser: async (userId) => {
          const token = await client.logIn(administrator.email, administrator.password);
          await client.deleteUser(userId, token);
          await client.logOut(token);
        },
      });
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

  registeredCustomer: async ({ apiClient, customerBuilder, administratorCleanup }, use, testInfo) => {
    const newCustomer = customerBuilder.build();
    const customer = await apiClient.registerCustomer(newCustomer);
    await use({ customer, password: newCustomer.password });
    if (administratorCleanup === undefined) {
      testInfo.annotations.push({
        type: annotationTypes.cleanupWarning,
        description: `Test account ${customer.email} was not deleted: TOOLSHOP_ADMIN_EMAIL and TOOLSHOP_ADMIN_PASSWORD are not set.`,
      });
      return;
    }
    await administratorCleanup.deleteUser(customer.id);
  },

  blockedThirdPartyRequests: [
    async ({ context, configuration }, use, testInfo) => {
      const firstPartyDomains = [configuration.siteAddress.hostname, configuration.apiAddress.hostname];
      const log = await blockThirdPartyRequests(context, firstPartyDomains, siteServiceHosts);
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
