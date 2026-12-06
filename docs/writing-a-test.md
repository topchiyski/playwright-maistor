# Writing a test

This walks through one test from an empty file to a green run. Read [architecture](architecture.md) first if you want the big picture.

## 1. Pick the folder and the tag

| You check | Folder | Tag |
|---|---|---|
| what a user sees and does | `tests/sample/ui` | `@ui` |
| the API alone | `tests/sample/api` | `@api` |
| set up through the API, check through the UI | `tests/sample/e2e` | `@e2e` |
| how a page looks | `tests/sample/visual` | `@visual` (CI only) |

## 2. Import from the fixtures, not from Playwright

```ts
import { expect, test } from '../../../src/fixtures/sample-fixtures';
```

This `test` knows the page objects, the API client and the test customer. It also blocks third-party trackers for you.

## 3. Ask for what you need, by name

```ts
test.describe('my account', { tag: '@e2e' }, () => {
  test('a new customer sees their name in the menu', async ({ registeredCustomer, loginPage, accountPage }) => {
    const { customer, password } = registeredCustomer;
    await loginPage.open();

    await loginPage.signIn(customer.email, password);

    await expect(accountPage.heading).toBeVisible();
    await expect(accountPage.navigation.customerMenu).toHaveText(`${customer.firstName} ${customer.lastName}`);
  });
});
```

What happens:

- `registeredCustomer` creates a new account through the API before the test and deletes it after, even if the test fails.
- `loginPage` and `accountPage` are page objects bound to this test's browser page.
- The test has three parts, split by blank lines: arrange, act, assert.

## 4. Check with web-first assertions

Use `await expect(locator).toBeVisible()`, `toHaveText()`, `toHaveURL()` and the like. They wait until the page is right, up to the time limit. Do not read a value and compare it yourself when an assertion can wait for it, and never add a fixed wait such as `waitForTimeout`.

## 5. Need a new element? Add it to the page object

```ts
// src/pages/account-page.ts
this.favoritesLink = page.getByRole('link', { name: 'Favorites' });
```

Prefer, in this order: a role and its name, a label, the visible text, then the site's `data-test` id. Avoid CSS classes and long paths; they change when the design changes.

## 6. Need a new API call? Add it to the client

Add a method to `ToolshopApiClient` that reads the answer with the `read*` helpers in `response-reader.ts`. Then add a unit test for it in `tests/unit/toolshop-api-client.test.ts`, using `FakeTransport`. The unit test runs without the network, in milliseconds.

## 7. Run it

```sh
npx playwright test tests/sample/e2e --project=sample-chromium --workers=1
npm run check
```

`npm run check` must pass before you open a pull request. Use full words in names; the linter will tell you if a name is too short ([0003](decisions/0003-names-and-lint-rules.md)).

## Rules of thumb

- One behavior per test, named as a sentence about the shop: "a search shows only matching products".
- Each test makes its own data. Never depend on another test or on the shared demo accounts.
- Anything secret goes through the fetch transport, never through a page or a Playwright request ([0007](decisions/0007-reports-and-what-is-public.md)).
