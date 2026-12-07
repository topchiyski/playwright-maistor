# Toolshop Product Page (Visitor View) Test Plan

## Application Overview

Plan for the Toolshop product page as a visitor sees it without signing in. Explored page: Combination Pliers, https://practicesoftwaretesting.com/product/01M97083R2HZMTAA7J2A5N9CCK (first product in the home page list). Scope is limited to five things: product name, price, description, quantity control and the Add to cart button. Sign in, checkout, cart contents, search, filters, other products and other pages are out of scope. Toolshop is shared: run with one worker, one browser, no waitForTimeout, no networkidle. Observed on the page: heading "Combination Pliers" (h1), price "$14.15", a long description paragraph, a quantity group (button "Decrease quantity", spinbutton "Quantity" with value 1, button "Increase quantity") and a button "Add to cart". Quantity limits and Add to cart behaviour were not exercised during exploration, so those expectations are marked as to be confirmed.

## Test Scenarios

### 1. Product page, visitor view

**Seed:** `tests/sample/seed.spec.ts`

#### 1.1. Product name is shown as the page heading

**File:** `tests/sample/product-page/product-name.spec.ts`

**Steps:**
  1. Start from the seed (Toolshop home page). Click the first product in the product list.
    - expect: The URL matches /product/<id>.
    - expect: The browser tab title starts with the product name.
  2. Read the level 1 heading on the product page.
    - expect: Exactly one level 1 heading is visible.
    - expect: Its text equals the name of the product clicked in the list (for example 'Combination Pliers').
    - expect: The name is not empty.

#### 1.2. Price is shown in dollar format and matches the list

**File:** `tests/sample/product-page/product-price.spec.ts`

**Steps:**
  1. From the home page, note the price shown on the first product card. Open that product.
    - expect: The product page loads.
  2. Read the price text near the product name.
    - expect: The price is visible.
    - expect: It matches the format $ followed by digits, a dot and two decimals (for example $14.15).
    - expect: It equals the price on the list card.
    - expect: The price is greater than zero.

#### 1.3. Description is visible and not empty

**File:** `tests/sample/product-page/product-description.spec.ts`

**Steps:**
  1. Open the first product from the home page.
    - expect: The product page loads.
  2. Locate the description paragraph under the price.
    - expect: The description is visible.
    - expect: It contains more than a few words of text (not blank or a placeholder).
    - expect: The text is not cut off by the layout and does not contain raw markup or 'undefined' or 'null'.

#### 1.4. Quantity control shows default value and its buttons

**File:** `tests/sample/product-page/quantity-default.spec.ts`

**Steps:**
  1. Open the first product from the home page.
    - expect: The product page loads.
  2. Inspect the quantity control.
    - expect: A spinbutton named 'Quantity' is visible with value 1.
    - expect: A button 'Decrease quantity' and a button 'Increase quantity' are visible and enabled.

#### 1.5. Increase quantity button raises the value by one

**File:** `tests/sample/product-page/quantity-increase.spec.ts`

**Steps:**
  1. Open the first product. Click 'Increase quantity' once.
    - expect: The Quantity field shows 2.
  2. Click 'Increase quantity' two more times.
    - expect: The Quantity field shows 4.

#### 1.6. Decrease quantity button lowers the value and stops at the minimum

**File:** `tests/sample/product-page/quantity-decrease.spec.ts`

**Steps:**
  1. Open the first product. Click 'Increase quantity' twice so the value is 3. Click 'Decrease quantity' once.
    - expect: The Quantity field shows 2.
  2. Click 'Decrease quantity' until the value is 1, then click it again.
    - expect: The value never goes below 1 (to be confirmed: it may also disable the button at 1).
    - expect: The value is never 0 or negative.

#### 1.7. Quantity field accepts a typed valid number

**File:** `tests/sample/product-page/quantity-typed-valid.spec.ts`

**Steps:**
  1. Open the first product. Clear the Quantity field and type 5.
    - expect: The field shows 5.
  2. Click 'Increase quantity'.
    - expect: The field shows 6.

#### 1.8. Quantity field handles invalid input

**File:** `tests/sample/product-page/quantity-typed-invalid.spec.ts`

**Steps:**
  1. Open the first product. Try typing the letters 'abc' into the Quantity field.
    - expect: The field does not accept letters (it stays empty or keeps the last valid value).
  2. Type 0, then move focus away from the field. Repeat with -1 and with 1.5.
    - expect: The page does not crash or show a blank screen.
    - expect: The value is rejected, corrected to a valid number, or flagged; the exact rule is to be confirmed by the tester and recorded.
  3. Type a very large number such as 99999 and move focus away.
    - expect: The page stays usable.
    - expect: The value is accepted, limited or flagged; the exact rule is to be confirmed and recorded.

#### 1.9. Add to cart button is visible and enabled for a visitor

**File:** `tests/sample/product-page/add-to-cart-visible.spec.ts`

**Steps:**
  1. Open the first product without signing in.
    - expect: A button named 'Add to cart' is visible and enabled.
    - expect: It is reachable with the Tab key and shows a focus indicator.

#### 1.10. Add to cart gives feedback to a visitor (single click)

**File:** `tests/sample/product-page/add-to-cart-click.spec.ts`

**Steps:**
  1. Open the first product. Leave quantity at 1. Click 'Add to cart' exactly once and wait for the confirmation to appear (web-first assertion, no fixed sleep).
    - expect: The visitor sees a confirmation (for example a message or the cart indicator updating); exact feedback is to be confirmed.
    - expect: The visitor stays on the product page and is not asked to sign in.
    - expect: The page shows no error message.
