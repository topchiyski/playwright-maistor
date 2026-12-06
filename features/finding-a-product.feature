@bdd @ui
Feature: Finding a product
  A guest who knows what they need finds it with the search box,
  and sees only products that match.

  @smoke
  Scenario Outline: A guest searches for a product by name
    Given a guest is on the home page
    When they search for "<search word>"
    Then every product shown has "<search word>" in its name

    Examples:
      | search word |
      | Pliers      |
      | Hammer      |
