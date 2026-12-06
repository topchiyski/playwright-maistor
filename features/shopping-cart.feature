@bdd @ui
Feature: Shopping cart
  A guest who has chosen a product puts it in the cart,
  and the cart badge counts it at once.

  Scenario: A guest adds the first product on the home page to the cart
    Given a guest is on the home page
    When they open the first product shown
    And they add 1 of it to the cart
    Then the shop confirms the product was added
    And the cart badge shows 1
