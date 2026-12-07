# Setup and teardown

## In Selenium

::: info Selenium WebDriver with JUnit 5, Java. Shown, not run.
Follows [Driver sessions](https://www.selenium.dev/documentation/webdriver/drivers/) in Selenium's documentation, which says to "always use quit instead of close to end the session".
:::

```java
class CartTest {
  private WebDriver driver;

  @BeforeEach
  void startBrowser() {
    driver = new ChromeDriver();
    // Sign in here, for every test in the class.
  }

  @AfterEach
  void endBrowser() {
    driver.quit();
  }
}
```

The browser, the sign in and the clean up live in the test class or a base class that every test class extends.

## In Playwright

A fixture is setup and teardown in one place: everything before `use` prepares, everything after it cleans up. This one signs a customer in.

<<< ../../tests/guide/setup-and-teardown.spec.ts#fixture

A test asks for the fixture by name, and gets it ready to use.

<<< ../../tests/guide/setup-and-teardown.spec.ts#use-fixture

## What changes

- **The browser is not your job.** Each test gets a fresh, isolated browser context and page; Playwright opens and closes them. Nothing leaks from one test to the next, such as cookies or a signed in session.
- **A test takes only what it names.** A test that does not ask for `signedInPage` does not pay for a sign in. A base class does it for every test.
- **Teardown runs even when the test fails**, because it lives in the same function as the setup.
- `test.beforeEach` and `test.afterEach` exist too, for simple cases inside one file.
- This framework's fixtures create a customer through the API before each test and delete it after: see [`src/fixtures/`](https://github.com/topchiyski/playwright-maistor/tree/main/src/fixtures).
