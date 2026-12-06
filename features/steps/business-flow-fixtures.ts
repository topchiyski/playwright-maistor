import { mergeTests } from '@playwright/test';
import { createBdd, test as businessFlowBase } from 'playwright-bdd';

import { test as sampleTest } from '../../src/fixtures/sample-fixtures';

/**
 * The business flows run on the same fixtures as the plain sample tests: page objects, third-party
 * blocking, and accounts created and deleted per test. playwright-bdd needs its own base test for its
 * step runner, so the two are merged. The generated test files import `test` from here.
 */
export const test = mergeTests(sampleTest, businessFlowBase);

export const { Given, When, Then } = createBdd(test);
