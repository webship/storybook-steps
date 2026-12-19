@build
Feature: The story index and the static build
  As a team that publishes its component workshop
  I want the build to hold every story and render each one
  So that what we publish is complete

  Scenario: The story index holds every component and story
    Then the story index should list the titles "Introduction, Components/Alert, Components/Badge, Components/Button, Forms/Login form"
    And the story index should hold 14 stories
    And the story index should hold 5 docs pages
    And the story index should hold the story "Signed In" of "Login form" with the tag "play-fn"
    And the story index should hold the story "Default" of "Badge" with the tag "autodocs"
    And the story index should not hold "Components/Modal"
    And the story index should not hold the story "Huge" of "Button"

  @static-build
  Scenario: The workshop is a static build
    Given I open the component workshop
    Then the workshop should be served from a static build

  Scenario: Every story renders
    Then every story should render without an error

  @dev-server
  Scenario: The workshop is the development server
    Given I open the component workshop
    Then the workshop should be served from its development server
