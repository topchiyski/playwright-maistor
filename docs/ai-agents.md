# Working on this repository with AI agents

This repository is set up for Claude Code. It ships the files Claude Code reads, Playwright's three test agents, and two browser servers. None of them runs in CI: CI runs the same checks for every change, whoever wrote it. Why it is set up this way: [decision 0014](decisions/0014-test-agents-and-browser-servers.md) and [decision 0015](decisions/0015-claude-code-project-files.md).

## What is in the repository

| File | What it does |
|---|---|
| `CLAUDE.md` | The commands, where things are, and the rules with their reasons. Claude Code reads it at the start of every session. |
| `.claude/rules/` | Rules that load only when Claude works on matching files: tests against the public site, and the run report. |
| `.claude/skills/` | Step by step guides Claude follows when the task fits: triage a flaky test, prepare a release. |
| `.claude/settings.json` | Claude may not read `.env` files or force push. After each edit, ESLint fixes the file and reports what it cannot fix. |
| `.claude/agents/` | Playwright's test agents: planner, generator and healer. |
| `.mcp.json` | Two browser servers: Playwright's test server, which the agents use, and the Playwright browser server for exploring a page. |

Your own notes go in `CLAUDE.local.md` and your own settings in `.claude/settings.local.json`. Git ignores both.

## The test agents

Playwright writes the three agent definitions with `npx playwright init-agents --loop=claude`, and writes them again when you run it after a Playwright upgrade. Leave them as Playwright wrote them; this repository's standards are in `CLAUDE.md` and the rules, which apply to the agents' output too.

- **Planner** explores the site in a browser, starting from the seed test `tests/sample/seed.spec.ts`, and saves a test plan in Markdown to `specs/`.
- **Generator** turns a plan's scenario into a test, checking every step in a live browser as it writes it.
- **Healer** runs failing tests, finds out why in the browser, and fixes the test, or marks it `test.fixme` with a note if it believes the site is at fault.

Use them from Claude Code, in this folder, by asking for them by name, for example: "Use the playwright-test-planner agent to plan tests for the product page, with the seed tests/sample/seed.spec.ts and the project sample-chromium." Name the project: in the recorded example below, the generator's seed tool did not find the seed without it.

What they write is a first draft. Review it as you would a colleague's pull request:

- Check the imports and locators. A test must use the fixtures in `src/fixtures/sample-fixtures.ts` and the page objects in `src/pages/`, and carry a tag. The agents read `CLAUDE.md` and the rules, so they often get this right, but not always.
- Run the test. The generator checks each step in a browser as it writes it, but it does not always run the finished test.
- Read every assertion: does it check what the scenario promises, or only what the page showed that day?
- Check the healer's fixes the same way. A changed assertion or a `test.fixme` needs a reason you agree with.

## A recorded example

Recorded on 7 December 2026 with Playwright 1.65.2, in one Claude Code session in this folder, one browser and one worker. The site showed no security check.

### What was asked

The planner was asked to explore the product page a visitor reaches from the home page, and to plan only what a visitor sees without signing in: name, price, description, quantity and the add to cart button. The generator was then asked to write one test from the plan: the product page shows the product's name, price and an enabled add to cart button.

### The planner

It took 32 seconds. It opened the home page, then the first product (Combination Pliers, $14.15), and saved [specs/product-page.md](../specs/product-page.md), kept here as it wrote it.

What it did well: it named every control by its role and accessible name, kept to the visitor's view, and marked what it had not tried as "to be confirmed".

What it got wrong:

- It wrote 10 scenarios when it was asked for five things to see. Typing into the quantity field and clicking add to cart go beyond what a visitor sees.
- It wrote expectations it never checked on the page: the tab title starts with the product name, the price equals the home page card, the add to cart button shows a focus ring.
- It proposed a folder per scenario under `tests/sample/product-page/`, one file each, not the repository's layout.
- It did not mention the 7 errors the page wrote to the browser console.

### The generator

It took 37 seconds. Its seed tool answered "seed test not found" twice for `tests/sample/seed.spec.ts`, and found it only once it was told the project `sample-chromium`. This is the test it wrote, as it wrote it:

```ts
// spec: specs/product-page.md
// seed: tests/sample/seed.spec.ts

import { expect, test } from '../../../src/fixtures/sample-fixtures';

test.describe('Product page, visitor view', { tag: '@ui' }, () => {
  test('shows the product name, price and an enabled add to cart button', async ({ homePage, productPage, page }) => {
    // Starting state: the seed (Toolshop home page, not signed in).
    await homePage.open();

    // 1. Click the first product in the product list.
    await homePage.productCards.first().click();
    await expect(page).toHaveURL(/\/product\//);

    // 2. On the product page:
    await expect(productPage.productName).toBeVisible();
    await expect(productPage.productName).not.toBeEmpty();
    await expect(productPage.unitPrice).toBeVisible();
    await expect(productPage.unitPrice).toHaveText(/^\$\d+\.\d{2}$/);
    await expect(productPage.addToCartButton).toBeVisible();
    await expect(productPage.addToCartButton).toBeEnabled();
  });
});
```

What it did well: it used the repository's fixtures and page objects and tagged the test, because `CLAUDE.md` and the rules say so.

What it got wrong:

- It never ran the test. Run once, it failed: the price element holds `14.15`, and the dollar sign the page shows sits outside it. The planner had read the price as the whole visible text, `$14.15`.
- Its price pattern would also fail on a price of a thousand or more, written with a comma.
- Its checks pass for any product with any name and any price. "Not empty" does not show that the page belongs to the product that was clicked.

### The rewrite

The test now lives in [tests/sample/ui/product-page.spec.ts](../tests/sample/ui/product-page.spec.ts), beside the other user interface tests. What changed, and why:

1. It reads the name and price of the first product in stock on the home page first (the product's own record says whether it is), and opens the product by its name, the way the cart test does. The draft took the first card of all; an hour after the recording that product was out of stock, with add to cart turned off. The product page must then show that name and that price, so the test checks that it is the right page, not just a page.
2. The price check compares with the card's price, without the dollar sign. That replaces the pattern, so the thousands comma no longer matters.
3. The address check and the `page` fixture are gone: the heading with the clicked product's name already proves where the test is, and everything goes through the page objects.
4. "Visible" and "not empty" on the name became one check for the exact name.
5. The step comments that only repeated the code are gone; one comment explains the dollar sign.
6. The file moved out of `tests/sample/generated/`. Every file under `tests/sample/` runs in the nightly run, so a draft must not wait there.

The rewritten test passed three runs in a row in Chromium, Firefox and WebKit, with one worker and no retries. The planner's other scenarios were not turned into tests: the product page now has one test for what a visitor sees, and the cart test already covers add to cart.

## Starting the browser servers

The first time Claude Code starts in this folder it asks whether to use the servers in `.mcp.json`. Say yes to use the agents. Both start with `npx`, so nothing extra is installed in the project; the browser server's version is pinned in `.mcp.json`.

If a server does not start on Windows outside WSL, add the same server name for yourself at local scope, run through `cmd /c`, for example:

```
claude mcp add --scope local playwright-test -- cmd /c npx playwright run-test-mcp-server
```

A local server with the same name is used instead of the one in `.mcp.json`, and it stays on your machine.

## Ground rules for any agent here

- The rules in `CLAUDE.md` apply: one worker against the public site, no attempt to get past its security check, no secrets in code or traces.
- An agent never pushes. A person reviews the change, runs `npm run check`, and pushes.
