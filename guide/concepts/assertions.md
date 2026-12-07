# Assertions

## In Selenium

::: info Selenium WebDriver with JUnit 5, Java. Shown, not run.
Selenium checks nothing itself: "WebDriver does not know a thing about testing: it does not know how to compare things, assert pass or fail" ([Selenium components](https://www.selenium.dev/documentation/overview/components/)). The assertion comes from the test framework, here JUnit.
:::

```java
String message = driver.findElement(By.cssSelector("[role=alert]")).getText();
assertEquals("Product added to shopping cart.", message);
```

`getText` reads the text once. If the message has not appeared yet, the test fails, unless an explicit wait comes first.

## In Playwright

Web-first assertions take a locator and retry until the page agrees.

<<< ../../tests/guide/assertions.spec.ts#web-first

A soft assertion records a difference and lets the test go on, so one run reports every difference. The test still fails at the end if any soft assertion failed.

<<< ../../tests/guide/assertions.spec.ts#soft

For a value that is not on the page, `expect.poll` asks again until the value matches.

<<< ../../tests/guide/assertions.spec.ts#poll

## What changes

- **Assertions and test runner come together.** `@playwright/test` brings both; there is no JUnit or TestNG to choose.
- **An assertion on a locator waits** (5 seconds by default, set in the config). An assertion on a plain value, such as `expect(count).toBe(4)`, checks once.
- **The failure message shows what was expected, what was found, and the locator**, and the trace shows the page at that moment. See [Reports](./reports).
