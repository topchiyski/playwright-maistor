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

On failure a test keeps a screenshot, and on a developer machine a video too; a retried test (CI only) keeps a trace. CI records no videos since 7 December 2026: the run by hand that day uploaded 1.6 GB to GitHub Pages, over its 1 GB limit. Measured on the published site, a video was about 9 MB, but a trace of a test that waited out its 2 minute timeout was 426 MB. So two more limits:

- In CI a trace keeps page snapshots, network and console, but not the film strip of screenshots.
- The site build adds up the site (`src/report/site-size.ts`). Over 900 MB, it leaves all trace archives out of the published copy, and the landing page says so and points to the run's own download on GitHub Actions, kept 7 days. A reader then cannot open those traces from the public report; we accept that on a bad night rather than a site that fails to publish.
- Since 0.3.0, every upload of a run's results (the report and traces, the mutation report, new visual baselines, the site, the results from the container image) is checked by `scripts/check-site-for-secrets.ts` in the same job first, and a hit stops the upload and fails the job. A download of a public repository's run can be read by anyone with a GitHub account, so it gets the same check as the site. Uploads are kept 7 days, not 14: long enough to look into a failure, short enough to hold little. When the private word list for the check is not available (GitHub does not give secrets to a pull request from a fork, or to Dependabot), nothing is checked and nothing is uploaded.

The HTML report of the nightly run, and of a full manual run, is published to GitHub Pages. A baseline run (0006) is not published. The report's title says that visual checks run only in CI, on Linux.

## What the public report holds

- Screenshots, videos and traces of the public practice site, Toolshop, on failure or retry.
- Request and response details in traces, including the made-up customers each test creates: example.com addresses, random passwords and placeholder street addresses. Those accounts are deleted after each test.
- The sign in token of a made-up customer may appear in a trace. It belongs to an account that no longer exists after the test.

What it never holds:

- The demo admin's address, password or token. They come from repository secrets and are used only by the `administratorCleanup` fixture. Playwright records the requests of its own API request contexts in traces, so the cleanup does not use one: it signs in and deletes through Node.js's own `fetch` (`src/api/fetch-transport.ts`), which Playwright does not record. The token stays inside the fixture; tests never receive it.
- Any real person's data. The suite never uses the shared demo customers.

## Since 0.2.0: more public content, and a check before it is published

The published site grows from one report to a landing page with:

- the standard HTML report, now under `standard/`, holding the same content as above, in three browsers and for the business flows;
- the run report under `custom/`, with `custom/metrics.json`: counts, durations, test titles, project names, tags, the first line of each error, and findings from named rules ([0010](0010-run-report-and-its-history.md));
- the history under `history/history.json`: for each run its start time, how it started, the commit, the counts and the run time;
- the mutation report under `mutation/`, with `mutation/badge.json`: the framework's own source code and which planted changes its unit tests caught ([0013](0013-mutation-testing.md)).

None of these holds anything the standard report did not already hold, except the history, which holds only counts and commit hashes.

Reviews alone are not enough, so the publishing job checks the whole site folder before it uploads it. A script searches every file, the trace archives and the standard report's embedded data included, for the values of the job's secrets and for a list of words that must never be public, kept in a repository secret. A hit, an archive it cannot read or a missing word list stops the publishing. Details in [0010](0010-run-report-and-its-history.md).

## Consequences

- If a change ever puts a secret into a page, a Playwright API request, a step title or an annotation, the check before publishing stops it. Reviews must still check for that. Any new call that carries a secret uses the fetch transport.
- Reports are kept by GitHub's own artifact and Pages rules; nothing else stores them.
