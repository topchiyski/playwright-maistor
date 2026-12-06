# 0006: Visual checks run in CI only

Status: accepted. Date: 2026-12-06.

## Context

A screenshot comparison is only as good as its baseline. Fonts, anti-aliasing and scrollbars differ between Windows, macOS and Linux, so a baseline made on a laptop fails on the CI runner, and the other way round. A visual check that fails for that reason teaches people to ignore it.

## Decision

- Visual tests carry the `@visual` tag and live in `tests/sample/visual/`. They cover two pages that rarely change: the sign in page and one product page (Combination Pliers). The chat and live activity buttons float over every page and change on their own, so they are masked.
- They run only in CI on Linux. Local scripts leave them out (`--grep-invert @visual`), and the tests also skip themselves anywhere else, so a baseline can never be made on another system by accident.
- Baselines live next to the tests under `__screenshots__/`, with the project and platform in the file name (`snapshotPathTemplate` in `playwright.config.ts`).
- Animations are disabled and the caret is hidden. A difference of up to 1% of the pixels passes (`maxDiffPixelRatio: 0.01`).

## Making or updating a baseline

1. Start the nightly workflow by hand (Actions, "Nightly", Run workflow) and choose `update_snapshots: missing`. Playwright writes any missing baseline and the test passes (Playwright 1.65 documents this mode).
2. The run uploads the new images as an artifact. Download it (`gh run download <run id>`), review each image, then commit them.
3. To replace a baseline after a real change to the page, delete the old image in the same pull request, then repeat steps 1 and 2.

The scheduled nightly run uses Playwright's default mode: a missing baseline is written to the run's output, but the test fails. Nothing is ever accepted silently.

## Consequences

- A local run never shows visual results. The CI report and the published report say so.
- A change to the shared site's look fails the nightly run, with the expected, actual and difference images in the report. That is the point of the check.
