---
paths:
  - "src/report/**/*.ts"
  - "scripts/build-site.ts"
  - "scripts/check-site-for-secrets.ts"
  - "tests/unit/report/**/*.ts"
---

# The run report and the site

- Every number on the run report is computed by code in `src/report/` from the run's files. Never write a number or a finding by hand, because readers check the page against `custom/metrics.json`.
- A number on the page goes through `reportMetrics` and is shown with its `data-metric` name. A new number needs a new metric name and a unit test.
- A finding comes from a named rule in `src/report/insight-rules.ts`, with the numbers it rests on. A new rule gets a unit test that fires it and one that keeps it silent.
- Trends count nightly runs only, and below seven runs they say how many runs they rest on.
- Colours and type live in `src/report/theme.css` only. Check light and dark: `npx playwright test --project=self-test --grep @report`.
- The page loads nothing from other hosts: no scripts, fonts or images.
- Anything new on the site passes `scripts/check-site-for-secrets.ts` before it is published. Never weaken that check to make a site pass; find out why it failed.
- After a change here run `npm run test:unit` and `npm run test:mutation`; the mutation score must stay at or above the break threshold in `stryker.config.json`.
