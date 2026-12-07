# Diagrams

Three pictures of the move. Each is drawn in your browser from text kept in this page, so it can be read with scripts off, and each carries a title and a description for screen readers.

## How a test reaches the browser

In Selenium, the test sends each command as a web request to a driver program, such as chromedriver, which controls the browser ([Selenium's components](https://www.selenium.dev/documentation/overview/components/)). Playwright keeps one connection open to the browser and sends its commands over it.

```mermaid
flowchart LR
  accTitle: How a test reaches the browser
  accDescr: A Selenium test sends each command as a web request to a driver program, which controls the browser. A Playwright test sends its commands over one open connection to the browser.
  seleniumTest[Selenium test in Java] -- "one web request per command" --> driver[Driver program, such as chromedriver]
  driver --> seleniumBrowser[Browser]
  playwrightTest[Playwright test in TypeScript] -- "one open connection" --> playwrightBrowser[Browser]
```

## Where the waiting happens

In Selenium, the test decides when to wait and for what. In Playwright, every action waits for its element, and every web-first assertion retries until the page agrees or the time runs out.

```mermaid
sequenceDiagram
  accTitle: Where the waiting happens
  accDescr: In Selenium the test asks a wait to check a condition until it is true, then clicks. In Playwright the test asks for a click, and Playwright itself waits until the element is ready before clicking.
  participant SeleniumTest as Selenium test
  participant Wait as WebDriverWait
  participant PlaywrightTest as Playwright test
  participant Playwright
  SeleniumTest->>Wait: until the button is clickable
  Wait-->>SeleniumTest: the button
  SeleniumTest->>SeleniumTest: click
  PlaywrightTest->>Playwright: click the button
  Playwright->>Playwright: wait until visible, stable, enabled
  Playwright-->>PlaywrightTest: clicked
```

## One flow, from old to new

The loop from [Steps](./steps), for each user flow.

```mermaid
flowchart TD
  accTitle: Moving one user flow
  accDescr: Pick the most painful flow and write it in Playwright. Run both versions in CI. If the new version passed every agreed run, delete the old one and pick the next flow. If not, fix the new version and run both again.
  pick[Pick the most painful flow] --> write[Write it in Playwright]
  write --> both[Run both versions in CI]
  both --> passed{New version passed every agreed run?}
  passed -- "yes" --> delete[Delete the old version]
  passed -- "no" --> fix[Fix the new version]
  fix --> both
  delete --> pick
```
