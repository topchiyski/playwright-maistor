---
name: flaky-test-triage
description: Use when a test passed only on a retry, fails now and then, or the run report lists it under "Passed only on a retry". Finds the cause from the evidence before changing any code.
---

# Triage a flaky test

A flaky test is a bug report about the test, the site or the framework. Find which before you change anything.

## 1. Gather the evidence

- The run report (`custom/` on the site, or `npx jiti scripts/build-site.ts` locally) lists the test under "Passed only on a retry", with its failure group.
- Open the standard report for that run: the failed attempt keeps a trace, a screenshot and a video. Read the first error line and the last actions before it.
- Look at the history: `history/history.json` on the site. One night or many?

## 2. Reproduce it

Run the one test many times, with one worker, against the public site:

```
npx playwright test --project=sample-chromium --workers=1 --repeat-each=10 --retries=0 -g "<test title>"
```

If it does not fail in 10 runs, try 30, then another browser project. Record how many runs failed.

## 3. Name the cause

Match the evidence to one of these, in this order:

1. **The test waits for the wrong thing.** A click before the answer it depends on, an assertion on a list that is still loading. Fix: wait for the response or use a web-first assertion (`toHaveText`, `toHaveCount`), in the page object.
2. **Shared data.** Two tests, or other people on the public site, change the same thing. Fix: give the test its own data (`registeredCustomer`, a fresh product search).
3. **The site was slow or failed.** A 5xx answer or a timeout in the trace's network tab. Fix: none in the test. Note it in the report; if it repeats, raise it with the site's owners.
4. **The framework.** A fixture that leaks state between tests. Fix it in `src/fixtures/` with a self-test that proves it.

## 4. Fix and prove it

- Change the smallest thing that removes the cause. Never add `waitForTimeout`, never raise a timeout to hide a wait, never add retries to one test.
- Run the same repeat command again: 0 failures in at least as many runs as it took to see the failure.
- In the commit message, write the cause and the evidence (failure count before and after).

If you cannot find the cause, say so, and leave the test as it is with a note in the issue. Do not mark it `test.fixme` without the maintainer's agreement.
