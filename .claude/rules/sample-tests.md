---
paths:
  - "tests/sample/**/*.ts"
  - "features/**/*.feature"
  - "features/steps/**/*.ts"
---

# Tests against the public Toolshop site

- Import `test` and `expect` from `src/fixtures/sample-fixtures.ts`, never from `@playwright/test`, because the fixtures add third party blocking and delete every account a test creates.
- Reach the page through the page objects in `src/pages/`. If a locator is missing, add it to the page object, because a change in the shop must be fixed in one place.
- Prefer `getByRole`, `getByLabel` and `getByTestId`. No CSS chains, no `waitForTimeout`, no `networkidle`.
- A test that needs an account asks for `registeredCustomer`. Never use the shop's shared demo customers, because other people use them at the same moment.
- Tag every test: `@smoke`, `@ui`, `@api` or `@e2e`, and `@visual` for screenshot checks.
- Never try to get past the site's security check. A test it blocks on CI is tagged `@local-only` and explained in `docs/decisions/0002-sample-site.md`.
- Run with one worker: `npm run test:sample`, `npm run test:bdd`. The public site is shared, so never raise the worker count against it.
- A Gherkin step stays thin: one or two page object calls. Business wording goes in the feature file, code in the step.
