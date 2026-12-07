# 0013: Mutation testing of the framework's own code

Status: accepted. Date: 2026-12-06.

## Context

Unit tests that run green prove little on their own: a test that asserts nothing also runs green. Mutation testing plants small changes in the code (a `>` becomes `>=`, a condition becomes `true`, a line is removed) and runs the unit tests against each one. A change the tests catch is "killed"; one they miss "survived" and points at a gap.

## Decision

- StrykerJS 10.1.1 with its Vitest runner ([0008](0008-wave-2-versions-and-sources.md)), configured in `stryker.config.json`, run with `npm run test:mutation`.
- It mutates the pure modules only: the API response readers and wire mapping, the configuration, the data builders, the host rules, and the report's reading, statistics, history, rules and mutation score. Page objects, fixtures and transports are left out: they are tested against real pages and services, not by unit tests.
- The first run on 2026-12-06 scored 75.22% (751 killed, 2 timed out, 205 survived, 43 not covered) in 22 seconds on the author's machine. The break threshold is that score rounded down to a multiple of five: **75**. A run below it fails.
- The weakest file is `src/report/insight-rules.ts` (56%): many rule sentences and edge numbers are not pinned by a test yet. That is the first place to add tests, and the threshold rises as the score does, again to a multiple of five.
- Update, 2026-12-07: each insight rule now has tests of its own (`tests/unit/report/insight-rules-each.test.ts`) that pin its exact sentence and evidence, and its silence just past each limit. `insight-rules.ts` rose from 56% to 94%, and the whole score from 78.62% to 89.19%. The break threshold rose one step of five, to **80**. Raising it a step at a time, not straight to the score rounded down, keeps room for a small honest change that adds a few code paths before its tests are complete.
- It runs on every push and pull request (it takes well under five minutes), and nightly. The nightly run publishes the HTML report under `mutation/` on the site, with `mutation/badge.json` for the README badge.

## Consequences

- A change that lowers the score below 80 fails the push check, so new code needs tests that would notice it breaking.
- The score depends on the tests, not on the code alone: deleting a test can lower it, which is the point.
- StrykerJS brings a dependency with a published moderate advisory (minimatch, a denial of service on crafted patterns) and no fix yet. It runs only on our own configuration, never on patterns from outside, so it is accepted and checked again at each upgrade.
