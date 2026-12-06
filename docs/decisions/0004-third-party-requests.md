# 0004: Third-party requests are blocked and counted

Status: accepted. Date: 2026-12-06.

## Context

The sample site loads analytics and tag manager scripts from other hosts (www.googletagmanager.com and region1.google-analytics.com on 2026-12-06). In a test they add nothing: they slow the page, make timing less steady, and send made-up visits to someone else's analytics.

## Decision

- An automatic fixture, `blockedThirdPartyRequests`, routes every request in the browser context. A request to the site or its API goes on (`route.fallback()`); anything else is aborted with `blockedbyclient` and counted by host.
- First party means the host names of `TOOLSHOP_BASE_URL` and `TOOLSHOP_API_URL`, and their subdomains (`src/network/host-rules.ts`). Addresses with no host, such as `data:` images, belong to the page itself and go on.
- Each test records how many requests were blocked, and to which hosts, as an annotation. The `request-guard` reporter adds them up and writes `test-results/request-guard-summary.json`.
- The framework's own tests use the same code with a second guard: any request to the public sample site is aborted and counted. The expected count is 0, so the push checks can never touch the shared site.

## Why `route.fallback()` and not `route.continue()`

Playwright runs route handlers in reverse order of registration. `fallback()` passes a request on to the next handler, so a later fixture (the self-test guard, or a test's own mock) can still see it. `continue()` would send it straight to the network and skip them.

## What we found while testing it

The first run on a developer machine counted requests to `injections.adguard.org` that no page asked for: a local ad blocker adds its own script to every page. The blocker handled them correctly, but checks that expected an exact count failed. The self-tests now check that the hosts the test page asks for are among the blocked hosts, not that nothing else was blocked. The domain guard test uses a fresh context and only the test page's own hosts.

## Consequences

- Tests do not depend on, or feed, third-party services.
- A new first-party host (for example a separate image host) must be added to the first-party list, or its requests will be blocked and the page may look broken. The per-test annotation shows the blocked hosts, so this is quick to spot.
