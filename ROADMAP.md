# Roadmap

What comes next, roughly in order. Each line says why. Version 0.1.0 is the first wave.

## Next

- **Firefox and WebKit in the nightly run.** They join once the sample suite is green in all three browsers three runs in a row. Until then the suite runs in Chromium only.
- **Playwright Test Agents** (planner, generator and healer, new in Playwright 1.56). Show how they plan and repair tests in this framework, with the result reviewed like any other change.
- **Playwright MCP.** Show an AI assistant driving a real browser through the Playwright MCP server, and where that helps a tester.
- **BDD.** Scenarios in plain language on top of the same page objects and fixtures, for teams that write tests with product owners.
- **A custom report** that shows the blocked hosts and the cleanup notes of each test next to its result.
- **Test management export**: send results to a test management tool such as Xray, from the JUnit XML each run already writes.
- **Mutation testing** of the framework's own code, with a score badge, to show the unit tests catch real faults.
- **Codespaces**: open the repository in the browser with everything installed.

## Waiting on others

- **TypeScript 7.** The latest TypeScript is 7. typescript-eslint supports up to 6.0 today, so we use 6.0.3. Move up when typescript-eslint supports 7 ([0001](docs/decisions/0001-versions-and-sources.md)). Dependabot ignores TypeScript major updates until then.
- **The two `@local-only` tests back in CI.** On GitHub runners the site shows its security check on the account and cart pages. Try allowing the check's subdomains by name, and bring the tests back only if the check passes a stock browser by itself ([0002](docs/decisions/0002-sample-site.md)).
- **automationexercise.com.** It was the first choice of sample site, but on 2026-12-06 it turned automated browsers away. Look again if that changes ([0002](docs/decisions/0002-sample-site.md)).
