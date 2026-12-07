# Steps

The [strategy](./strategy) in order. Each step ends with something you can check.

## 1. Count what you have

List the suite's tests with their run time and how often each failed without a bug in the last month. **Done when** you have that list, sorted by pain.

## 2. Set up the Playwright project

Start a project with `npm init playwright@latest`, beside the old suite or in its own repository. In `playwright.config.ts`, set the address of the site, the browsers, and `testIdAttribute` if your pages already carry a test attribute (this guide's shop uses `data-test`). **Done when** one empty test runs green in CI.

## 3. Bring over the shared pieces

Before any test: the settings (addresses, accounts from environment variables, never from files in the repository), the test data, and the API helpers. Page objects come later, one page at a time. **Done when** a test can create its own data through the API and clean it up.

## 4. Move one flow, end to end

Pick the most painful flow from step 1. Write it with [locators that follow what the user sees](./concepts/locating-elements), [no fixed waits](./concepts/waiting), [web-first assertions](./concepts/assertions) and [fixtures for setup and teardown](./concepts/setup-and-teardown). **Done when** it passes three runs in a row locally and in CI.

## 5. Run both suites in CI

Run the new test beside its old version for the agreed number of runs. Compare failures. **Done when** the new version has passed every run, and any old failure in the same runs was found to be timing, not a bug.

## 6. Delete the old version, and repeat

Delete the old test in the same change that marks the new one as its replacement. Go back to step 4 with the next flow. **Done when** the list from step 1 is empty, or [the rest should stay](./should-you-migrate).

## 7. Retire the old jobs

Remove the Selenium jobs, the Grid if nothing else uses it, and their settings. **Done when** CI runs one suite.
