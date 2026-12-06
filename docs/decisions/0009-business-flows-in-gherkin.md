# 0009: Business flows in Gherkin, the rest in plain Playwright

Status: accepted. Date: 2026-12-06.

## Context

Gherkin (Given, When, Then) earns its cost where people outside the team read the tests: a product owner checks that a flow matches the business rule, and a test management tool such as Xray links each scenario to a requirement. Everywhere else it is a translation layer between the reader and the code.

## Decision

Three flows are written as feature files in `features/` and run by [playwright-bdd](https://github.com/vitalets/playwright-bdd) on Playwright's own runner:

| Feature | Scenario | Why it is a business flow |
|---|---|---|
| Finding a product | A guest searches for a product by name (an outline over two search words) | the first thing a shopper does; the outline shows one scenario run over a table of examples |
| Shopping cart | A guest adds the first product on the home page to the cart | the step that turns a visit into a sale |
| Customer account | A registered customer signs in and sees the account page | the flow behind every returning customer |

Everything else stays plain Playwright: the API checks, the end to end checks that compare the API with the page, the visual checks and the framework's own tests. They are read by engineers, and Gherkin would add nothing for them.

How it is built:

- The steps in `features/steps/` are thin. Each one calls the same page objects as the plain tests (`src/pages/`), so a change in the shop is fixed in one place.
- The steps run on the same fixtures as the plain sample tests, merged with playwright-bdd's own base test (`features/steps/business-flow-fixtures.ts`). Third party blocking and the account that is created and deleted for each test come for free.
- Tags in the feature files become Playwright tags. `@local-only` on the account scenario keeps it out of the nightly run for the reason in [0002](0002-sample-site.md), exactly as for the plain test it mirrors.
- `npx bddgen` turns the feature files into test files in `.features-gen/` (ignored by git); `npm run test:bdd` runs it first.
- The run writes Cucumber JSON (`test-results/cucumber.json`) and JUnit XML (`test-results/cucumber-junit.xml`). Xray and most other test management tools import both; the optional Xray upload is in [0012](0012-xray-results.md).

## Consequences

- Two of the three flows also exist as plain tests. That is on purpose: the same check in both styles shows the trade off in one repository.
- A step whose wording changes in a feature file must change in its step file too. `bddgen` fails on a step with no definition, so the mismatch shows before any browser starts.
