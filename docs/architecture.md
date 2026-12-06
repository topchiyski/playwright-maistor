# Architecture

## The layers

```
tests                      what to check: tests/sample, tests/self-test, tests/unit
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

`blockThirdPartyRequests` routes every request: the shop, its API and the named site services (today only the site's security check, `challenges.cloudflare.com`) go on; anything else is aborted and counted by host ([0004](decisions/0004-third-party-requests.md)).

### Reporter (`src/reporters`)

`request-guard-reporter.ts` adds up the blocked and guarded requests of every test, prints one line at the end, and writes `test-results/request-guard-summary.json`.

### The local shop (`self-test-site`)

A small shop with the same test ids and page structure as Toolshop, served by `server.mts` on `127.0.0.1:4173`. Playwright starts it for the self-tests (`webServer` in `playwright.config.ts`). The framework's page objects are tested against it, so a change to a page object is checked in seconds, offline.

## Projects

`playwright.config.ts` has two projects:

| Project | Tests | Site | Workers | Budget per test |
|---|---|---|---|---|
| `self-test` | `tests/self-test` | the local shop | Playwright's default, in parallel | 30 seconds |
| `sample-chromium` | `tests/sample` | Toolshop | one (`npm run test:sample` and the nightly run say so) | 120 seconds ([0002](decisions/0002-sample-site.md)) |

## CI

- `.github/workflows/ci.yml`, on every push and pull request: lint, types, unit tests, self-tests. Never the public site.
- `.github/workflows/nightly.yml`, at 03:17 UTC and by hand: the sample suite with one worker, visual checks included and `@local-only` tests left out ([0002](decisions/0002-sample-site.md)), then the report to GitHub Pages. A manual run with `update_snapshots: missing` makes visual baselines instead ([0006](decisions/0006-visual-checks.md)).
- Every workflow can only read the repository. Only the Pages deploy job may write, and only to Pages.
