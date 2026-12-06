# 0010: A run report beside the standard one, and its history

Status: accepted. Date: 2026-12-06.

## Context

Playwright's HTML report is excellent at one question: why did this test fail? It shows every step, error, screenshot, video and trace. It does not try to answer the questions a team asks across tests and across nights: how healthy is the suite, which tests are flaky, where does the time go, is it getting better or worse, and what should we fix first?

## Decision

We keep the standard report exactly as Playwright makes it, and publish a run report beside it. A landing page links both. The run report extends the standard one; it never replaces it.

### Every number comes from the run, by rules in the code

- The run writes Playwright's JSON report (`test-results/results.json`). `src/report/run-results.ts` reads it strictly: a missing field fails with its path, never with a wrong number.
- `src/report/run-statistics.ts` computes totals by status, browser, project and tag; flaky tests (failed, then passed on a retry); durations (slowest five, median, 95th percentile by nearest rank); retries and their cost; and failure groups (first error line, digits replaced by `#`). The rules are written at the top of the file.
- `src/report/insight-rules.ts` holds named rules. Each one either fires, with a sentence and the numbers it rests on, or stays silent. The page shows the rule's name beside each finding and lists every rule at the end.
- No sentence or number on the page is written by hand or by a model when the report is made.
- Every number on the page is tied to a metric name (`data-metric`). `custom/metrics.json` publishes the same names and values, so anyone can check the page against a fresh computation from the run's files.

### History and trends

- The history is not committed to the repository. At the start of the publishing steps, the nightly workflow reads `history/history.json` from the live site, appends this run's summary, and publishes it again with the report. It keeps the latest 90 runs.
- A missing or unreadable history starts a new one, and the run report says which and why.
- Each entry records how the run started: `nightly` (the schedule) or `on demand` (by hand). Trends count nightly runs only, so a busy day of runs by hand does not bend them.
- A trend is drawn from two nightly runs up. Below seven it says "based on n runs so far".
- The nightly workflow has a concurrency group, so a run by hand and a scheduled run never write the history at the same time.

### Look and accessibility

- Every colour and type setting is in `src/report/theme.css`. A personal brand drops in by changing that file only. Light and dark follow the reader's system.
- The page loads nothing from outside: no scripts, no fonts, no images from other hosts.
- Self-tests open the page in a browser and check the keyboard path (the skip link first, failure groups open with the keyboard), the names a screen reader reads (sections, tables, charts), and run the accessibility checker in light and dark ([0011](0011-accessibility-checker-license.md)).

### A check before anything is published

GitHub hides secret values in logs, but not in files a workflow publishes. Error text in a report could carry one. So the publishing job runs `scripts/check-site-for-secrets.ts` on the whole site folder before it uploads it:

- It searches every text file, every entry of the trace archives, and the archive the standard report embeds in its page, for the values of the job's secrets (as they are and as they appear in an address) and for the words in the `SITE_CHECK_TERMS` repository secret.
- A hit, an archive it cannot read, or a missing `SITE_CHECK_TERMS` stops the publishing. It prints where a hit is and the item's number, never the value.
- It uses Node.js only, so the publishing job, which holds the Pages permission, installs nothing.
- Unit tests plant made-up secrets in a result file, a trace archive and an embedded archive, and prove each is found.

## Consequences

- The run report is only as good as its rules. Each rule has unit tests, and a changed rule changes a test.
- The history lives on the site. If the site is deleted, the history starts again, and the page says so.
- The words in `SITE_CHECK_TERMS` must never appear in a legitimate report, or every publish stops. Words that also have an everyday meaning belong in reviews, not in that list.
