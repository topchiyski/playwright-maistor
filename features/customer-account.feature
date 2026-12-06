@bdd @e2e
Feature: Customer account
  A customer who registered can sign in and lands on their account page,
  greeted by name.

  # @local-only: on GitHub runners the site shows its security check on the account page (docs/decisions/0002).
  @smoke @local-only
  Scenario: A registered customer signs in and sees the account page
    Given a customer has registered
    When they sign in with their email address and password
    Then they see their account page
    And the menu shows their full name
