@docs
Feature: Docs pages
  As a person who uses the components
  I want each component documented with its stories and its props
  So that I can use it without reading its code

  Scenario: The docs page of a component
    Given I open the docs page of "Components/Button"
    Then the docs page of "Components/Button" should be open
    And the docs page should have the title "Button"
    And the docs page should show "A button for the one action a person takes next."
    And the docs page should show the stories "Primary, Secondary, Danger, Disabled"
    And the args table should list "label, variant, size, disabled, onClick"
    And the args table should mark "label" as required
    And the args table should describe "label" as "The text on the button."
    And the args table should show the default "'medium'" for "size"

  Scenario: The code of a story on the docs page
    Given I open the docs page of "Button"
    When I show the code of the story "Danger" on the docs page
    Then the code on the docs page should contain "label=\"Delete\""

  Scenario: A docs page of its own
    Given I open the docs page of "Introduction"
    Then the docs page should have the title "Component workshop"
    And the docs page should show "Open a story in the sidebar"
