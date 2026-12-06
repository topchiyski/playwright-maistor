import { expect } from '@playwright/test';

import { Given, Then, When } from './business-flow-fixtures';

// Steps for a registered customer. The account comes from the `registeredCustomer` fixture: created
// through the API before the scenario and deleted after it, pass or fail.

// The fixture registered the customer before the scenario began; this step names that in the flow.
Given('a customer has registered', ({ registeredCustomer }) => {
  expect(registeredCustomer.customer.id).not.toBe('');
});

When('they sign in with their email address and password', async ({ registeredCustomer, loginPage }) => {
  await loginPage.open();
  await loginPage.signIn(registeredCustomer.customer.email, registeredCustomer.password);
});

Then('they see their account page', async ({ accountPage, page }) => {
  await expect(page).toHaveURL(/\/account$/);
  await expect(accountPage.heading).toBeVisible();
});

Then('the menu shows their full name', async ({ registeredCustomer, accountPage }) => {
  const { firstName, lastName } = registeredCustomer.customer;
  await expect(accountPage.navigation.customerMenu).toHaveText(`${firstName} ${lastName}`);
});
