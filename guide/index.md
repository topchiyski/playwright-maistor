# About this guide

This guide is for testers and developers who have browser tests in **Selenium WebDriver with Java** and are thinking about **Playwright Test with TypeScript**. It shows the same idea in both, side by side, and says what changes.

## How the guide stays true

- **Every Playwright sample runs.** Each one is taken, line for line, from a test file in [`tests/guide/`](https://github.com/topchiyski/playwright-maistor/tree/main/tests/guide). Those tests run on every push, against a small shop that runs on the build machine. If a sample stops working, the push check fails before the guide is published.
- **The Selenium samples are shown, not run.** Each one follows a page of [Selenium's own documentation](https://www.selenium.dev/documentation/), linked beside it. They show the usual way to do the same thing, not a weak version of it.
- **Versions:** Playwright 1.65.2 on Node.js 26.14.0. The Selenium side follows the Selenium 4 documentation as read on 7 December 2026.

## How to read it

1. Start with [Should you migrate at all?](./should-you-migrate). Sometimes the answer is no.
2. Then [Strategy](./strategy) and [Steps](./steps): how to move a suite without stopping the team.
3. [Diagrams](./diagrams) shows the moving parts as pictures.
4. The concept pages compare one thing at a time: [locating elements](./concepts/locating-elements), [waiting](./concepts/waiting), [assertions](./concepts/assertions), [setup and teardown](./concepts/setup-and-teardown), [page objects](./concepts/page-objects), [API calls](./concepts/api-calls), [running in parallel](./concepts/running-in-parallel) and [reports](./concepts/reports).

The samples come from the [playwright-maistor](https://github.com/topchiyski/playwright-maistor) framework, which the guide's own tests use.
