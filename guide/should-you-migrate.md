# Should you migrate at all?

A migration costs weeks of work that adds no new test. Do it for a reason you can measure, not because a tool is new.

## Good reasons to stay with Selenium

- **Your suite is stable and cheap to keep.** If tests rarely fail without a real bug, the main gain of a move is gone.
- **You must test in a browser Playwright does not drive.** Playwright drives its own builds of Chromium, Firefox and WebKit, and installed Chrome and Edge. WebKit is the engine inside Safari, not Safari itself. If you must test in Safari on a Mac, in old browser versions, or on a device cloud built around WebDriver, Selenium and [Selenium Grid](https://www.selenium.dev/documentation/grid/) are made for that.
- **Your team writes only Java, and wants to keep it that way.** Playwright also has a Java version. Moving to it keeps your language and your test runner; this guide's TypeScript samples translate line by line.

## Good reasons to move

- **Tests fail because of timing.** Selenium's own documentation names fixed sleeps as "the main cause of flaky Selenium tests" ([source](https://www.selenium.dev/documentation/ai_agents/)). Playwright waits for each element before acting on it, and its assertions retry until the page agrees. See [Waiting](./concepts/waiting).
- **You need to see why a test failed in CI.** Playwright's trace keeps the page, the network and the console for each step, and its HTML report needs no plug-in. See [Reports](./concepts/reports).
- **You want API calls and browser steps in one test**, or fake answers from the server. Both are built in. See [API calls](./concepts/api-calls).
- **Your front end is written in TypeScript.** Tests in the same language are easier for developers to read and fix.

## A quick check

Answer these before you plan anything:

1. How many tests failed last month without a real bug? If the answer is close to none, stay.
2. Which browsers must you test? If one is outside Playwright's list, stay, or move only the rest.
3. Who will keep the new tests working? If nobody on the team writes TypeScript, consider Playwright for Java.
4. Can you run both suites side by side for a few weeks? If not, wait until you can. [Strategy](./strategy) explains why.
