# API calls

## In Selenium

::: info Selenium WebDriver, Java. Shown, not run.
Shortened from [Network events](https://www.selenium.dev/documentation/webdriver/bidi/w3c/network/) in Selenium's documentation, which uses WebDriver BiDi in Firefox.
:::

```java
try (Network network = new Network(driver)) {
  CompletableFuture<ResponseDetails> future = new CompletableFuture<>();
  network.onResponseCompleted(future::complete);
  driver.get("https://www.selenium.dev/selenium/web/bidi/logEntryAdded.html");
  ResponseDetails response = future.get(5, TimeUnit.SECONDS);
}
```

Selenium drives the browser and nothing else, so it has no client of its own for calling an API. Java teams add one, such as a REST library or Java's own HTTP client. Selenium 4 can watch the browser's network through WebDriver BiDi, as above.

## In Playwright

The `request` fixture calls the API directly, with the same base address as the browser.

<<< ../../tests/guide/api-calls.spec.ts#request

`page.route` answers the page's own requests with made-up data, so a test can show a state the real server rarely gives, such as an empty list or an error.

<<< ../../tests/guide/api-calls.spec.ts#route

## What changes

- **One tool for the browser and the API.** A test can create its data through the API and check it in the page, with one set of settings.
- **Faking the server is built in**, in every browser Playwright drives.
- **Mind what the report keeps.** Playwright records the `request` fixture's calls in its traces. This framework sends any call that carries a password or token through its own client instead, because its reports are public ([decision 0007](https://github.com/topchiyski/playwright-maistor/blob/main/docs/decisions/0007-reports-and-what-is-public.md)).
