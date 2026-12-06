# 0011: The accessibility checker and its license

Status: accepted. Date: 2026-12-06.

## Context

The run report must be readable by everyone: enough contrast, a keyboard path, and names a screen reader can read. Playwright checks the keyboard path and the roles itself. For the full set of WCAG rules we want a checker.

The widely used checker is axe-core, with its Playwright package `@axe-core/playwright` (4.14.1, read on 2026-12-06 at https://www.npmjs.com/package/@axe-core/playwright). Both are under the Mozilla Public License 2.0. This project is under the MIT license, and its other dependencies are under MIT or Apache 2.0.

## Decision

We use `@axe-core/playwright` as a development dependency, exactly as published:

- The MPL 2.0 is a file level copyleft license. Its conditions apply to the files of the covered software, and to changes made to them.
- We never copy, change or ship any axe-core file. npm installs it for the self-tests only. The framework itself, and anything built on it, does not need it to run.
- Our own code stays under MIT.

If the checker's license or its terms ever change in a way that does not fit, the fallback is ready: Playwright's own checks of the keyboard path, the roles and an aria snapshot, which the self-tests already run, plus a contrast check written in this repository.

## Consequences

- `npm ls @axe-core/playwright` shows it only under `devDependencies`.
- A reviewer who wants no copyleft dependency at all can remove the four accessibility tests (each page, light and dark) in `tests/self-test/report-page.spec.ts`; every other test keeps working.
