# Reports

## In Selenium

::: info Selenium WebDriver, Java. Shown, not run.
From [Selenium components](https://www.selenium.dev/documentation/overview/components/) in Selenium's documentation.
:::

WebDriver "does not know a thing about reporting". The report comes from the test framework and the build tool around it: JUnit's results as XML, made into a page by a build plug-in or a separate reporting library. Screenshots on failure are code the team writes, usually in a teardown method.

## In Playwright

Reporters are part of the runner. This project's config writes Playwright's HTML report, JUnit XML for CI tools, JSON for its own run report, and Cucumber's formats for its business flows:

<<< ../../playwright.config.ts#guide-reporters

Inside a test, steps give the report its structure.

<<< ../../tests/guide/reports.spec.ts#steps

Attachments and notes add evidence and context to the test's entry in the report.

<<< ../../tests/guide/reports.spec.ts#attach

## What changes

- **One command, a full report.** The HTML report shows each test's steps, errors, attachments, and on failure the screenshot and trace.
- **The trace is the big one.** It records each step with the page as it was, the network and the console, and opens in the browser. A failure in CI can be studied without running it again.
- **This project publishes its reports** every night: Playwright's report, a run report with trends, and the mutation report, on the [project's site](https://topchiyski.github.io/playwright-maistor/).
