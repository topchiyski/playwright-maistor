# 0002: The sample site

Status: accepted. Date: 2026-12-06.

## Context

The sample suite shows the framework on a real public site, with a UI and an API. The first choice was automationexercise.com. It is a practice site for automation, and its API list page says so.

On 2026-12-06, every address on that site first answered with a verification page ("One moment, please..."). That includes robots.txt, the API list and the API itself. The page runs a script that checks for signs of an automated browser, such as `navigator.webdriver` and a headless user agent. A client passes only if every check passes.

We tried it once in each mode with stock Playwright Chromium (1.65.2), with nothing changed:

- Headless: `navigator.webdriver` was true, and the user agent said `HeadlessChrome`. The real page never loaded. A follow-up API call from the same browser context still got the verification page (`text/html`), not JSON.
- Headed: `navigator.webdriver` was true. Same result.

Plain HTTP clients such as curl also get only the verification page.

We do not hide automation from a site. We never spoof the user agent, remove the webdriver flag, add stealth plugins or solve challenges. A site that turns automated browsers away has made its choice, and a test framework must respect it.

## Decision

The sample suite runs against Toolshop, a practice web shop for software testing:

- Site: https://practicesoftwaretesting.com (version 5)
- API: https://api.practicesoftwaretesting.com
- API description (OpenAPI 3.2.0, "Toolshop API" 5.0.0): https://api.practicesoftwaretesting.com/docs?api-docs.json, shown at https://api.practicesoftwaretesting.com/api/documentation
- Source and README: https://github.com/testsmith-io/practice-software-testing

What we checked on 2026-12-06, before writing any test:

- No verification gate. The API answered plain HTTP with JSON.
- The site's robots.txt (https://practicesoftwaretesting.com/robots.txt) starts with "A learning platform for software testing / test automation." It allows `/` and asks crawlers to skip `/account`, `/admin`, `/auth` and `/checkout`. Robots rules are for crawlers that index pages (RFC 9309). A test suite is not a crawler, and nothing on the site forbids automated tests. The API host's robots.txt disallows nothing.
- No terms page for the hosted site was found. The project's license covers its source code, which we do not copy or host.

## Test accounts

- The suite creates its own customer accounts through `POST /users/register`. Each has a made-up address on example.com and a random password. It never uses the shared demo customers.
- The API description says "Admin role is required to delete a specific user" (`DELETE /users/{userId}`). A customer cannot delete its own account. To delete the accounts it created, the suite's cleanup signs in as the site's documented demo admin. It uses that admin for this cleanup and nothing else.
- The admin's address and password come from the environment variables `TOOLSHOP_ADMIN_EMAIL` and `TOOLSHOP_ADMIN_PASSWORD`. In CI they are repository secrets. They are never in the repository. When they are missing, the cleanup is skipped with a warning, and the made-up accounts stay on the shared site.
- The suite never places an order, so the accounts it creates have no orders that would block deletion.

## What the first runs showed (2026-12-06)

- The site loads a passive script from its content network (`/cdn-cgi/challenge-platform/.../jsd/main.js`). It is not a gate: pages and the API answer normally to stock Playwright Chromium. We leave it alone, like everything else on the site.
- Some of the site's own script files (`chunk-*.js`) sometimes took about 29 seconds to arrive on a first visit, and at other times under a second. The cause is not confirmed: it may be the site's content network or filtering software on the machine that ran the tests. Every test starts with an empty cache, so any test can meet it.
- So the sample project gives each test 120 seconds and each assertion 15 seconds. The self-test project keeps Playwright's defaults (30 and 5 seconds), because its pages are served locally and never wait for the network.
- Adding to the cart works as the page shows it: `POST /carts` answers 201, then `POST /carts/{id}` answers 200, and the page shows an alert, "Product added to shopping cart."

## Two tests run on developer machines only (2026-12-06)

The first two nightly runs on GitHub runners failed the same two tests, each on its retry too:

- `a customer created through the API can sign in through the UI` (`tests/sample/e2e/api-and-ui.spec.ts`), on the account page after sign in.
- `a product added to the cart shows in the badge and the cart` (`tests/sample/ui/shop.spec.ts`), on the cart page.

In both, the site showed its Cloudflare security check page ("Performing security verification") instead of the shop. On a home connection the site does not show it, and both tests pass there; the runner's data center address is the likely reason. The first run blocked the check itself, which 0004 then fixed by allowing `challenges.cloudflare.com` by name. In the second run the check page loaded and stayed on the check until the assertion timed out. It also asked for `brunhild.challenges.cloudflare.com`, which the exact-name rule blocked. Whether the check would then let a stock browser through, or would need a person, is not proven.

What we do: the two tests are tagged `@local-only`. The nightly workflow leaves them out with `--grep-invert @local-only`; `npm run test:sample` on a developer machine still runs them. Nothing about the browser changes, and the tests never solve, click or wait out a check (see 0004 and the rule above). Every other UI test, the API tests and the visual checks still run in CI. The roadmap has a line to bring the two back.

The probe, 7 December 2026. With `brunhild.challenges.cloudflare.com` allowed by name too, two runs by hand included the `@local-only` tests (`include_local_only`), in Chromium, Firefox and WebKit, with the customer account business flow, also tagged `@local-only`:

- The first (run 47735634930) proved nothing for the cart: the first product on the home page was out of stock, so the cart tests never reached the cart page. The tests now pick the first product in stock.
- In the second (run 47745241288) every `@local-only` test failed on its first attempt and on its retry, 14 attempts in all, and every one of them was on the security check page: the account page after sign in, and the cart page after the badge had already counted the product.

So the check does not let a stock browser through from a GitHub runner, and the tests stay `@local-only`. Every test without the tag passed in that run, in all three browsers.

## Consequences

- Two of the sample suite's tests, and the customer account business flow, run only on developer machines, so the nightly report does not cover sign in through the UI or the cart page.
- The site is shared and public. The full suite runs only at night and on demand, with one worker, never on push.
- If Toolshop changes or goes down, the nightly run fails with a trace, and the push checks stay green. They never touch the site.
- If automationexercise.com opens up to automated browsers again, the roadmap has a line to look at it again.
