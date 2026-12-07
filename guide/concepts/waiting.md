# Waiting

## In Selenium

::: info Selenium WebDriver, Java. Shown, not run.
Follows [Waiting strategies](https://www.selenium.dev/documentation/webdriver/waits/) in Selenium's documentation.
:::

```java
// An implicit wait: one setting for every element lookup in the session (the default is 0).
driver.manage().timeouts().implicitlyWait(Duration.ofSeconds(2));

// An explicit wait: for one condition, where the next line needs it.
new WebDriverWait(driver, Duration.ofSeconds(3))
    .until(ExpectedConditions.elementToBeClickable(By.cssSelector("#id")));
```

Selenium's documentation warns: "Do not mix implicit and explicit waits. Doing so can cause unpredictable wait times." Its example: an implicit wait of 10 seconds and an explicit wait of 15 seconds "could cause a timeout to occur after 20 seconds".

## In Playwright

No wait is written. The product list arrives from the API after the page loads, and the click waits for the link on its own.

<<< ../../tests/guide/waiting.spec.ts#actions-wait

When the next step depends on an answer from the server, wait for that answer, not for a length of time.

<<< ../../tests/guide/waiting.spec.ts#wait-for-response

## What changes

- **Every action waits for its element.** Before a click, Playwright checks that the locator matches one element, and that it is visible, stable, able to receive the click and enabled ([Auto-waiting](https://playwright.dev/docs/actionability)).
- **Assertions wait too.** `expect(locator).toHaveText(...)` checks again and again until the page agrees or the time runs out. See [Assertions](./assertions).
- **There is no global wait setting to tune**, so nothing to mix up. One time limit per action and one per assertion, both in the config.
- **Never sleep.** A fixed pause is too short on a slow day and too long on every other day. This framework's rules forbid `waitForTimeout` and `networkidle` for that reason.
