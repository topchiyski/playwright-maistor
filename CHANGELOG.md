# Changelog

All notable changes to this project are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Playwright 1.66.0, in the package and in the container image, and Mermaid 13 for the guide's diagrams.

### Fixed

- The nightly run failed on 29 December 2026 when the shop's list showed a sold out product as in stock. The tests now ask the product itself before they use it.
- The nightly run tries the publishing step a second time when GitHub Pages cannot find the site it was just given, as on 22 December 2026.
- Known security problems in older copies of `vite`, `esbuild` and `minimatch` that VitePress and Stryker bring in: two overrides in `package.json` give them the fixed versions.
- The docs said the published container image starts private. The first publish, 0.3.0, came out public, and it stays public. Records 0017 and 0018, the architecture page and the roadmap now say so, and the README shows how to pull it.

## [0.3.0] - 2026-12-07

The third wave: an optional container image, a tested migration guide from Selenium, and a higher mutation score.

### Added

- An optional container image on Playwright's own image for the same Playwright version (Ubuntu 26.04 LTS), with Node.js 26.14.0 checked against nodejs.org's published sums. It runs as a non-root user. One command runs the sample suite; adding an npm script at the end runs that instead.
- A CI workflow that builds the image on every push to main, every pull request and every night, runs the self-tests in it, and checks the files the image adds, their names and its build history for secrets. The sample suite runs in the image by hand only.
- A version check that fails the push checks when the image's Playwright or Node.js version differs from the project's.
- A `--secret-values-only` switch for the secret check, used for the image's public third-party files (node_modules and Node.js), whose ordinary text contains common words from the private list. The image's own files, every file name and the build history still get the full check.
- A migration guide, "From Selenium to Playwright", published under `guide/` on the project's site: whether to migrate, a strategy, steps, diagrams, and eight concepts side by side. Built with VitePress, with diagrams from Mermaid drawn by a small renderer of our own.
- The guide's Playwright samples in `tests/guide/`, run against the local shop in `npm run check`, on every push, in the container image and every night, with a badge.
- Checks of the built guide before it is published: every page answers, passes the accessibility checker in light and dark mode, and shows exactly the code that ran.
- A link to the guide on the site's landing page.
- A security policy (SECURITY.md): only the latest release on main is supported, and a vulnerability is reported privately through GitHub's private vulnerability reporting, never in a public issue.
- A workflow that publishes the container image to GitHub's container registry on a version tag. It builds the image once, runs the self-tests and guide samples in it and checks it, then publishes that same image under the version, its minor line and the commit. A new package starts private.
- Tests for each rule of the run report on its own: its exact sentence, the numbers it shows, and its silence just past each limit.

### Changed

- Every upload of a run's results is now checked for secrets and private words in the same job first, and kept 7 days instead of 14.
- The mutation testing break threshold rose from 75 to 80 percent ([0013](docs/decisions/0013-mutation-testing.md)).

### Fixed

- The run report's trend line said the nightly run count twice ("0 so far (based on 0 runs so far)"), the second time without its metric name. It now says it once, through the metric.

## [0.2.0] - 2026-12-07

The second wave: business flows, the run report, Xray, mutation testing, and the files for AI coding agents.

### Added

- Firefox and WebKit run the sample suite every night, after three green local runs in a row in each. Visual checks stay in Chromium.
- Business flows in Gherkin with playwright-bdd: finding a product, the shopping cart, and a customer account. They reuse the page objects and fixtures and write Cucumber JSON and JUnit XML.
- A run report beside Playwright's standard report: health at a glance, findings from named rules, trends across nightly runs, failures and flaky tests, where the time goes, and totals by browser, project and tag. Every number is computed from the run's files and published in `custom/metrics.json`.
- A history of the last 90 runs on the published site, each labelled nightly or on demand; trends count nightly runs only.
- A landing page linking the standard report, the run report and the mutation report.
- A check before publishing that searches the whole site, trace archives included, for secret values and listed words.
- An optional Xray Cloud upload, off without its settings, tested against a fake Xray server.
- Mutation testing with StrykerJS on every push and every night, with a break threshold of 75 percent and a badge.
- Accessibility checks of the report pages in light and dark mode.
- Playwright's test agents, Playwright's test server and the Playwright browser server for Claude Code, with a seed test.
- A recorded example of the test agents in docs/ai-agents.md: the planner's plan, the generator's draft, what each got wrong, and the rewrite, which became a product page test in the sample suite.
- Claude Code project files: `CLAUDE.md`, two rules, two skills, and settings that deny reading `.env` files and force pushes and lint each edited file.
- A dev container for Codespaces, built and checked in CI.
- Decision records 0008 to 0016, docs/xray.md and docs/ai-agents.md.

### Changed

- The site's security check is now allowed on its `brunhild` subdomain too.
- The published report moved under `standard/`; the site's front page is now the landing page.
- A nightly run started by hand can include the `@local-only` tests, to check whether the site's security check now lets them through.
- Tests that add to the cart pick the first product in stock, because the shop's stock is shared and changes.
- The published site stays under GitHub Pages' 1 GB: CI records no videos, its traces leave out the film strip, and over 900 MB the site build leaves the traces out and says so on the landing page.

## [0.1.0] - 2026-12-06

The first wave: the framework, its own tests, the sample suite, CI and the published report.

### Added

- Typed configuration from environment variables, checked at start, with plain error messages.
- A Toolshop API client on a transport interface, with strict reading of every answer.
- Page objects for the home, product, sign in, account and cart pages.
- A customer builder with random example.com addresses and strong random passwords.
- Fixtures: page objects, API client, a customer created and deleted for each test, third-party blocking that lets the site's own security check through by name.
- A request guard reporter that counts blocked third-party requests and any self-test request to the public site.
- Unit tests that fail on any real network call, and framework self-tests against a local shop.
- A sample suite against Toolshop: UI, API and end to end tests, tagged `@smoke`, `@ui`, `@api` and `@e2e`. Two tests that meet the site's security check on GitHub runners are tagged `@local-only` and left out of the nightly run.
- Visual checks of two stable pages, run only in CI on Linux.
- CI on every push and pull request; a nightly run with one worker that publishes its report to GitHub Pages.
- Dependabot, issue templates and a pull request template.
- Documentation: README, getting started, architecture, writing a test, contributing, roadmap, and decision records 0001 to 0007.

[Unreleased]: https://github.com/topchiyski/playwright-maistor/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/topchiyski/playwright-maistor/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/topchiyski/playwright-maistor/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/topchiyski/playwright-maistor/releases/tag/v0.1.0
