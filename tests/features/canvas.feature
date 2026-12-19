@canvas
Feature: The canvas and its toolbar
  As a person who reviews components
  I want to see and use a story in the canvas
  So that I can check what the component renders

  Scenario: A story renders in the canvas
    Given I open the story "Primary" of "Components/Button"
    Then the story "Primary" of "Components/Button" should be open
    And the canvas should show no error
    And the canvas should have the button "Save changes"
    And the "Save changes" button in the canvas should be enabled
    And the "Save changes" button in the canvas should have the style "background-color" of "rgb(22, 82, 160)"
    And the "Save changes" button in the canvas should have the style "font-size" of "14px"

  Scenario: Acting in the canvas changes the story
    Given I open the story "Empty" of "Login form"
    Then the canvas should have the heading "Sign in"
    When I fill in "User name" with "editor" in the canvas
    And I click the "Sign in" button in the canvas
    Then the canvas should show "Enter your user name and password."
    When I fill in "Password" with "a password" in the canvas
    And I click the "Sign in" button in the canvas
    Then the canvas should show "Welcome, editor."
    And the canvas should not show "Enter your user name and password."

  Scenario: A dismissible alert closes
    Given I open the story "Info" of "Components/Alert"
    Then the canvas should not have the button "Close the alert"
    When I set the control "dismissible" to "true"
    Then the canvas should have the button "Close the alert"
    When I click the "Close the alert" button in the canvas
    Then the canvas should show "The alert is closed."
    And the canvas should not have the heading "Heads up"
    When I reload the story
    Then the canvas should have the heading "Heads up"
    And the control "dismissible" should be "true"

  Scenario: A story opens in isolation
    Given I open the story "Danger" of "Components/Button"
    When I open the story in isolation
    Then the story "Danger" of "Components/Button" should show in isolation
    And the canvas should show "Delete"
    And the "Delete" button in the canvas should have the style "background-color" of "rgb(176, 32, 32)"

  @js-off
  Scenario: A story that does not exist shows the error display
    When I open the story id "components-button--nope"
    Then the canvas should show the error "Couldn't find story matching"

  Scenario: The toolbar changes the background and the viewport
    Given I open the story "Primary" of "Components/Button"
    When I choose the background "dark" in the toolbar
    Then the canvas background should be "rgb(51, 51, 51)"
    And the "Preview background" should show "dark" in the toolbar
    And the address should keep the global "backgrounds.value" as "dark"
    When I choose the viewport "Small mobile" in the toolbar
    Then the canvas should be 320 by 568 pixels
    And the "Viewport size" should show "Small mobile" in the toolbar
    When I turn on the "Outline tool" in the toolbar
    Then the "Outline tool" should be on in the toolbar
    And the address should keep the global "outline" as "!true"
    When I turn off the "Outline tool" in the toolbar
    Then the "Outline tool" should be off in the toolbar
