# Running in parallel

## In Selenium

::: info Selenium Grid. Shown, not run.
From [When to use Grid](https://www.selenium.dev/documentation/grid/applicability/) in Selenium's documentation.
:::

Selenium Grid "runs test suites in parallel against multiple machines (called Nodes)". Selenium's documentation gives its gain as a formula:

```text
Number of Tests * Average Test Time / Number of Nodes = Total Execution Time
```

Running tests at the same time inside one machine is the test framework's job, for example JUnit's or TestNG's parallel settings, each test with its own driver.

## In Playwright

Playwright Test runs test files in parallel worker processes by default. One line lets the tests inside a file run in parallel too.

<<< ../../tests/guide/running-in-parallel.spec.ts#parallel-file

Each test has its own browser context, so tests that run at the same time never see each other's cookies or storage.

<<< ../../tests/guide/running-in-parallel.spec.ts#isolation

## What changes

- **Parallel by default, on one machine**, with no Grid to run. Set the number of workers with `--workers` or in the config. To spread a suite over several CI machines, use `--shard`.
- **Isolation is free.** Starting a new browser context takes milliseconds, so every test can have one.
- **Be kind to shared sites.** This framework runs everything against the public practice shop with one worker, because many people share it. Parallel runs are for sites you own.
