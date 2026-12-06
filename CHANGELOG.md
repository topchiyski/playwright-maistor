# Changelog

All notable changes to this project are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/topchiyski/playwright-maistor/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/topchiyski/playwright-maistor/releases/tag/v0.1.0
