# Locating elements

## In Selenium

::: info Selenium WebDriver, Java. Shown, not run.
Follows [Locator strategies](https://www.selenium.dev/documentation/webdriver/elements/locators/) in Selenium's documentation.
:::

```java
WebElement emailField = driver.findElement(By.id("email"));
WebElement signInButton = driver.findElement(By.cssSelector("input[type=submit]"));
```

`findElement` looks for the element once, at that moment, by a technical detail of the page: an id, a CSS selector or an XPath. Selenium 4 also offers relative locators, such as "above" or "near" another element.

## In Playwright

The same sign in form, found by what the user sees: the field's label and the button's role and name.

<<< ../../tests/guide/locating-elements.spec.ts#by-role-and-label

One product in a list: take every link, keep the one with the product's name, then look inside it.

<<< ../../tests/guide/locating-elements.spec.ts#filter-a-list

When a page gives nothing better, a test id attribute is the stable fallback.

<<< ../../tests/guide/locating-elements.spec.ts#by-test-id

## What changes

- **A locator is a description, not an element.** It is looked up again each time it is used, so a page that redraws itself does not leave the test holding a stale element. Selenium's `StaleElementReferenceException` has no counterpart.
- **Find elements the way a user does.** Playwright's documentation recommends roles and names first, then labels and text, and test ids when those are missing ([Locators](https://playwright.dev/docs/locators)). A test found that way breaks when the user would notice a change, not when a class name changes.
- **A locator must match one element** before an action runs. If two match, the action fails and says so, instead of quietly taking the first.
