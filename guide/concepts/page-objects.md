# Page objects

## In Selenium

::: info Selenium WebDriver, Java. Shown, not run.
Shortened from [Page object models](https://www.selenium.dev/documentation/test_practices/encouraged/page_object_models/) in Selenium's documentation.
:::

```java
public class LoginPage {
  private final WebDriver driver;
  private final By usernameLocator = By.id("username");
  private final By passwordLocator = By.id("passwd");
  private final By loginButtonLocator = By.id("login");

  public LoginPage(WebDriver driver) {
    this.driver = driver;
    if (!"Login".equals(driver.getTitle())) {
      throw new IllegalStateException("This is not the login page");
    }
  }

  public HomePage loginAs(String username, String password) {
    driver.findElement(usernameLocator).sendKeys(username);
    driver.findElement(passwordLocator).sendKeys(password);
    driver.findElement(loginButtonLocator).submit();
    return new HomePage(driver);
  }
}
```

Selenium's documentation gives the rule this framework also follows: "Page objects themselves should never make verifications or assertions."

## In Playwright

The framework's own sign in page object, whole. Its locators are `Locator` objects, made once in the constructor and looked up again on each use.

<<< ../../src/pages/login-page.ts

The test uses the page object for the steps, and checks the result itself.

<<< ../../tests/guide/page-objects.spec.ts#page-object-in-test

## What changes

- **Locators can be fields.** A `By` in Selenium is a recipe for `findElement`; a Playwright `Locator` is already lazy, so it can be a field with no stale element risk.
- **No waits inside the page object.** Selenium page objects often wrap each step in an explicit wait. Playwright's actions wait on their own.
- **Fixtures hand out page objects.** Here the test asks for `loginPage` and gets one built for its page, instead of writing `new LoginPage(page)` in every test.
