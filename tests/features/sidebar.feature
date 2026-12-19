@sidebar
Feature: The sidebar and its story tree
  As a person who reviews components
  I want to find each component and its stories in the sidebar
  So that I can open the one I need

  Scenario: The workshop opens on its first page
    Given I open the component workshop
    Then the docs page of "Introduction" should be open
    And the sidebar should list "Introduction"
    And the sidebar should list "Components"
    And the sidebar should list "Button" under "Components"
    And the sidebar should list "Login form" under "Forms"
    And the sidebar should not list "Button" under "Forms"
    And the sidebar should not list "Modal"

  Scenario: A component lists its docs page and its stories in order
    Given I open the component workshop
    When I expand "Components/Button" in the sidebar
    Then "Components/Button" should be expanded in the sidebar
    And the sidebar should list the entries "Docs, Primary, Secondary, Danger, Disabled" of "Components/Button"
    And the sidebar should list the entries "Docs, Empty, Signed In, Missing Password" of "Login form"
    And "Components/Button" should have 4 stories
    And "Badge" should have 3 stories

  Scenario: A story opens from the sidebar
    Given I open the component workshop
    When I select the story "Secondary" of "Components/Button" in the sidebar
    Then the story "Secondary" of "Components/Button" should be open
    And the workshop title should be "Components / Button - Secondary"
    And the canvas should show "Cancel"
    When I select the docs page of "Alert" in the sidebar
    Then the docs page of "Alert" should be open

  Scenario: A component collapses and expands again
    Given I open the story "Primary" of "Components/Button"
    Then "Components/Button" should be expanded in the sidebar
    When I collapse "Components/Button" in the sidebar
    Then "Components/Button" should be collapsed in the sidebar
    When I expand "Components/Button" in the sidebar
    Then "Components/Button" should be expanded in the sidebar

  Scenario: The search finds a component and opens it
    Given I open the component workshop
    When I search the sidebar for "contrast"
    Then the sidebar search should find "Low Contrast" in "Components / Badge"
    When I open the search result "Low Contrast"
    Then the story "Low Contrast" of "Badge" should be open
    And the canvas should show "Draft"
    When I search the sidebar for "zzzz"
    Then the sidebar search should find nothing
    When I clear the sidebar search
    Then the sidebar should list "Button" under "Components"
