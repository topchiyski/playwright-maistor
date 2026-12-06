# 0007: Reports, and what the public report holds

Status: accepted. Date: 2026-12-06.

## Context

A test framework shown in public should show its results in public too: a reader can open last night's run and see every step. But a report holds screenshots, videos, traces and request details, so we must know exactly what goes into it.

## Decision

Every run writes:

| Output | Where | Who reads it |
|---|---|---|
| Live progress | `list` locally, `github` in CI (failures become notes on the commit) | the person or CI log watching the run |
| HTML report | `playwright-report/` | people; the nightly one is published |
| JUnit XML | `test-results/junit.xml` | CI tools and dashboards |
| Request guard summary | `test-results/request-guard-summary.json`, and one line at the end of the run | anyone checking that the push checks never touched the public site (0004) |

On failure a test keeps a screenshot and a video; a retried test (CI only) keeps a trace.

The HTML report of the nightly run, and of a full manual run, is published to GitHub Pages. A baseline run (0006) is not published. The report's title says that visual checks run only in CI, on Linux.

## What the public report holds

- Screenshots, videos and traces of the public practice site, Toolshop, on failure or retry.
- Request and response details in traces, including the made-up customers each test creates: example.com addresses, random passwords and placeholder street addresses. Those accounts are deleted after each test.
- The sign in token of a made-up customer may appear in a trace. It belongs to an account that no longer exists after the test.

What it never holds:

- The demo admin's address, password or token. They come from repository secrets and are used only by the `administratorCleanup` fixture. Playwright records the requests of its own API request contexts in traces, so the cleanup does not use one: it signs in and deletes through Node.js's own `fetch` (`src/api/fetch-transport.ts`), which Playwright does not record. The token stays inside the fixture; tests never receive it.
- Any real person's data. The suite never uses the shared demo customers.

## Consequences

- If a change ever puts a secret into a page, a Playwright API request, a step title or an annotation, it would be published. Reviews must check for that. Any new call that carries a secret uses the fetch transport.
- Reports are kept by GitHub's own artifact and Pages rules; nothing else stores them.
