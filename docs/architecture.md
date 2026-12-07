# Architecture

## The layers

```
tests                      what to check: tests/sample, tests/self-test, tests/guide, tests/unit
  |
fixtures                   what each test gets: src/fixtures
  |
pages, API client, data    how to reach the shop: src/pages, src/api, src/data
  |
transport, network         how requests travel: src/api/*-transport.ts, src/network
  |
configuration              where the shop is: src/configuration
```

Each layer uses only the layers below it. A test never builds a request or a locator by hand; it asks a page object or the API client.

## The parts

### Configuration (`src/configuration`)

`readConfiguration()` reads the environment once, at the start of the run, and returns typed values: two `URL`s and, when set, the admin credentials. A bad value stops the run with a message that names the variable. Defaults point at the public Toolshop site.

### API client (`src/api`)

- `ToolshopApiClient` has one method per endpoint the suite uses: register, sign in, products, search, brands, categories, carts, delete a user.
- It talks only to an `HttpTransport` interface. There are three transports:
  - `PlaywrightTransport`, on Playwright's API request context. Its requests show in traces. Used by tests.
  - `FetchTransport`, on Node.js fetch. Not recorded in traces. Used only by the cleanup that signs in as admin, so no secret reaches a report ([0007](decisions/0007-reports-and-what-is-public.md)).
  - `FakeTransport`, in the unit tests. No network at all.
- Answers are read field by field (`response-reader.ts`). If the API changes a field's type, the error names the exact field: `products.data[0].price must be a number, but it is string.`
- The API speaks snake_case. Only `src/api/wire/` uses those names; everything else uses camelCase types ([0003](decisions/0003-names-and-lint-rules.md)).

### Page objects (`src/pages`)

One class per page: home, product, sign in, account, cart, and the navigation bar they share. Locators prefer what a user sees: roles and names first (`getByRole('button', { name: 'Add to cart' })`), then the site's own test ids (`data-test`). Methods are actions a user takes (`searchFor`, `addToCart`, `signIn`), and each waits for its result.

### Test data (`src/data`)

`CustomerBuilder` makes a valid customer with a random example.com address and a strong random password. A test changes only what it cares about: `new CustomerBuilder().withFirstName('Ada').build()`. The randomness comes from a `RandomSource`, so unit tests can make it predictable.

### Fixtures (`src/fixtures`)

- `page-fixtures.ts`: the page objects.
- `sample-fixtures.ts`: the API client, a `registeredCustomer` that is created before the test and deleted after it, and automatic third-party blocking.
- `self-test-fixtures.ts`: the same blocking, plus a guard that aborts and counts any request to the public site. Its expected count is 0.

### Network (`src/network`)

`blockThirdPartyRequests` routes every request: the shop, its API and the named site services (today only the site's security check, on `challenges.cloudflare.com` and its `brunhild` subdomain) go on; anything else is aborted and counted by host ([0004](decisions/0004-third-party-requests.md)).

### Reporter (`src/reporters`)

`request-guard-reporter.ts` adds up the blocked and guarded requests of every test, prints one line at the end, and writes `test-results/request-guard-summary.json`.

### Business flows (`features`)

Feature files in Gherkin describe three flows in business words. `features/steps/` maps each step to one or two page object calls, on the same fixtures as the code tests. `npx bddgen` turns the features into Playwright tests in `.features-gen/` ([0009](decisions/0009-business-flows-in-gherkin.md)).

### The run report (`src/report`, `scripts/build-site.ts`)

- `run-results.ts` reads Playwright's JSON report strictly; `run-statistics.ts` computes totals, flaky tests, durations, retries and failure groups.
- `run-history.ts` keeps the latest 90 runs and computes trends from nightly runs only; `insight-rules.ts` turns the numbers into findings, each from a named rule.
- `report-page.ts` and `landing-page.ts` render plain HTML with the styles of `theme.css`; every number carries its metric name.
- `scripts/build-site.ts` builds the published site; `scripts/check-site-for-secrets.ts` checks it before it is published ([0010](decisions/0010-run-report-and-its-history.md)).

### Xray upload (`src/xray`)

`readXraySettings` reads the `XRAY_` settings and turns the upload off without them; `XrayClient` signs in and imports on Node.js fetch, so no secret reaches a trace; `scripts/upload-to-xray.ts` runs it after the tests ([0012](decisions/0012-xray-results.md)).

### The local shop (`self-test-site`)

A small shop with the same test ids and page structure as Toolshop, served by `server.mts` on `127.0.0.1:4173`. Playwright starts it for the self-tests (`webServer` in `playwright.config.ts`). The framework's page objects are tested against it, so a change to a page object is checked in seconds, offline. It also serves the built migration guide at its GitHub Pages address, so the guide's pages are checked as readers will see them.

### The migration guide (`guide`, `tests/guide`, `tests/guide-site`)

- `guide/` holds the pages of "From Selenium to Playwright", built with VitePress into `site/guide` (`npm run guide:build`).
- Every Playwright sample on a page is included from a test in `tests/guide/`, between `// #region` markers. Those tests run against the local shop, so a sample in the guide is code that ran, never code that was only typed.
- Diagrams are written in Mermaid inside the pages. A small renderer of our own (`guide/.vitepress/mermaid-fence.ts` and `theme/mermaid-diagrams.ts`) draws them in the browser, and draws them again when the reader switches to dark mode.
- `tests/guide-site/` checks the built guide: every page answers with one main heading, passes the accessibility checker in light and dark mode, and shows exactly the sample lines that ran (`src/guide/snippet-includes.ts`).
- `src/report/guide-badge.ts` and `scripts/write-guide-badge.ts` write the guide samples badge ([0019](decisions/0019-migration-guide.md)).

### The container image (`Dockerfile`)

- An optional route: the framework with its browsers, on Playwright's own image for the same Playwright version, pinned by digest. Node.js is pinned to the exact release in `.nvmrc` and checked against the sums nodejs.org publishes.
- The tests run as the image's non-root user. The default command runs the sample suite; an npm script at the end of the command runs that instead.
- `scripts/check-image-versions.ts` fails the push checks when the image and the project name different Playwright or Node.js versions ([0018](decisions/0018-container-image.md)).

## Projects

`playwright.config.ts` has seven projects:

| Project | Tests | Site | Workers | Budget per test |
|---|---|---|---|---|
| `self-test` | `tests/self-test` | the local shop | Playwright's default, in parallel | 30 seconds |
| `guide-samples` | `tests/guide` | the local shop | Playwright's default, in parallel | 30 seconds |
| `guide-site` | `tests/guide-site`, after `npm run guide:build` | the built guide, served by the local shop | Playwright's default | 30 seconds |
| `sample-chromium` | `tests/sample` | Toolshop | one (`npm run test:sample` and the nightly run say so) | 120 seconds ([0002](decisions/0002-sample-site.md)) |
| `sample-firefox`, `sample-webkit` | `tests/sample`, without the visual checks | Toolshop | one | 120 seconds |
| `business-flows-chromium` | `features/`, through `.features-gen/` | Toolshop | one | 120 seconds |

## CI

- `.github/workflows/ci.yml`, on every push and pull request: lint, types, the image version check, unit tests, mutation testing, self-tests, the guide samples, and the checks of the built guide. Never the public site.
- `.github/workflows/nightly.yml`, at 03:17 UTC and by hand: the sample suite in three browsers and the business flows, with one worker, visual checks included and `@local-only` tests left out ([0002](decisions/0002-sample-site.md)); the Xray upload when it is set up; mutation testing. Then it builds the site, with the history read from the live site, builds the guide into it, runs the guide samples and checks the guide's pages, writes the guide samples badge, checks the whole site for secrets, and publishes it to GitHub Pages. A manual run with `update_snapshots: missing` makes visual baselines instead ([0006](decisions/0006-visual-checks.md)).
- `.github/workflows/dev-container.yml`, when the container or the dependencies change: builds the dev container and runs the unit tests in it ([0016](decisions/0016-dev-container.md)).
- `.github/workflows/image.yml`, on every push to main, every pull request and every night: builds the container image, runs the self-tests and guide samples in it, and checks the files it adds, their names and its build history for secrets. By hand, it can also run the sample suite inside the image, never beside the nightly run ([0018](decisions/0018-container-image.md)).
- `.github/workflows/publish-image.yml`, on a version tag only: builds the image once, tests and checks it as above, and publishes that same image to GitHub's container registry, tagged with the version, its minor line and the commit. The package is public ([0018](decisions/0018-container-image.md)).
- Every workflow can only read the repository. Only two jobs may write: the Pages publishing job, only to Pages, and the image publishing job, only to packages.
