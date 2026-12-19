@addons
Feature: Interactions, accessibility and the addon panel
  As a person who reviews components
  I want to see the result of a story's play function and of its accessibility checks
  So that I know the component works and can be used by everyone

  Scenario: The play function of a story passes
    Given I open the story "Signed In" of "Login form"
    Then the interactions should pass
    And the interactions should list the step "Fill in the form" as passed
    And the interactions should list the step "Sign in" as passed
    And the interactions should list the step "toHaveTextContent" as passed
    And the addon panel should have the tab "Interactions" with the count 5
    And the canvas should show "Welcome, editor."
    And the actions should log "onLogin" 1 time

  Scenario: The play function runs again
    Given I open the story "Dismissed" of "Components/Alert"
    Then the interactions should pass
    And the canvas should show "The alert is closed."
    When I rerun the interactions
    Then the interactions should pass
    And the interactions should list the step "The alert is gone" as passed

  Scenario: The accessibility checks of a story
    Given I open the story "Primary" of "Components/Button"
    Then the accessibility checks should find 0 violations
    And the accessibility checks should report the pass "Button name"

  Scenario: The accessibility checks find a contrast problem
    Given I open the story "Low Contrast" of "Badge"
    Then the accessibility checks should find 1 violation
    And the accessibility checks should report the violation "Color contrast"

  Scenario: The addon panel hides and comes back
    Given I open the story "Primary" of "Components/Button"
    Then the addon panel should have the tab "Controls"
    And the addon panel should have the tab "Accessibility"
    When I hide the addon panel
    Then the addon panel should be hidden
    When I show the addon panel
    Then the addon panel should be shown
