# 0004: Third-party requests are blocked and counted

Status: accepted. Date: 2026-12-06.

## Context

The sample site loads analytics and tag manager scripts from other hosts (www.googletagmanager.com and region1.google-analytics.com on 2026-12-06). In a test they add nothing: they slow the page, make timing less steady, and send made-up visits to someone else's analytics.

## Decision

- An automatic fixture, `blockedThirdPartyRequests`, routes every request in the browser context. A request to the site, its API or a named site service (see below) goes on (`route.fallback()`); anything else is aborted with `blockedbyclient` and counted by host.
- First party means the host names of `TOOLSHOP_BASE_URL` and `TOOLSHOP_API_URL`, and their subdomains (`src/network/host-rules.ts`). Addresses with no host, such as `data:` images, belong to the page itself and go on.
- Each test records how many requests were blocked, and to which hosts, as an annotation. The `request-guard` reporter adds them up and writes `test-results/request-guard-summary.json`.
- The framework's own tests use the same code with a second guard: any request to the public sample site is aborted and counted. The expected count is 0, so the push checks can never touch the shared site.

## Why `route.fallback()` and not `route.continue()`

Playwright runs route handlers in reverse order of registration. `fallback()` passes a request on to the next handler, so a later fixture (the self-test guard, or a test's own mock) can still see it. `continue()` would send it straight to the network and skip them.

## What we found while testing it

The first run on a developer machine counted requests to `injections.adguard.org` that no page asked for: a local ad blocker adds its own script to every page. The blocker handled them correctly, but checks that expected an exact count failed. The self-tests now check that the hosts the test page asks for are among the blocked hosts, not that nothing else was blocked. The domain guard test uses a fresh context and only the test page's own hosts.

## The site's own security check is allowed by name

The first CI run of the sample suite, on a GitHub runner, failed two tests. In both, the site showed a Cloudflare security check page instead of the shop, and the page said the browser could not reach `challenges.cloudflare.com`. The per-test annotations listed that host among the blocked ones. On a home connection the site does not show the check, so the local runs had never met it. The runner's data center address is the likely reason it shows there.

The blocker was breaking the site's own security check. That check is part of how the site is served, not an ad or a tracker, so it is now allowed:

- `siteServiceHosts` in `src/network/host-rules.ts` is a short, named list of hosts that work for the site. It holds two entries, `challenges.cloudflare.com` and, since 0.2.0, `brunhild.challenges.cloudflare.com`, a host the same check asked for on a GitHub runner ([0002](0002-sample-site.md)). Each entry has a comment saying why. Other subdomains stay blocked.
- A service host must match exactly. Subdomains, other hosts of the same company (such as `static.cloudflareinsights.com`, which is analytics and stays blocked) and look-alikes do not match. Unit tests in `tests/unit/host-rules.test.ts` cover this.
- `blockThirdPartyRequests` takes the list as an argument. The sample suite passes `siteServiceHosts`; the self-tests pass an empty list, because the local pages use no site services. A self-test checks that a named service host goes through while the other planted host stays blocked, without leaving the machine.

What we do not do: nothing about the browser changes. The tests do not hide that they are automated, do not change how the browser presents itself, and do not solve, click or wait out a check. If the site's check ever needs a person, the test fails and the report shows the check page. Those tests then run on developer machines only, with the reason in decision record 0002.

## Consequences

- Tests do not depend on, or feed, third-party services. The one exception is the site's own security check, which the site itself requires.
- A new first-party host (for example a separate image host) must be added to the first-party list, or its requests will be blocked and the page may look broken. The per-test annotation shows the blocked hosts, so this is quick to spot.
