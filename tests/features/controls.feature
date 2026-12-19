@controls
Feature: Controls and actions
  As a person who reviews components
  I want to change a story's args from the panel
  So that I can see every state of the component

  Scenario: The controls list the props of the component
    Given I open the story "Primary" of "Components/Button"
    When I open the "Controls" panel
    Then the controls should be "label, variant, size, disabled, onClick"
    And the control "label" should be required
    And the control "label" should be "Save changes"
    And the control "variant" should offer "primary, secondary, danger"
    And the control "size" should offer "small, medium, large"

  Scenario: Changing the controls renders the story again and keeps the args in the address
    Given I open the story "Primary" of "Components/Button"
    When I set the control "label" to "Publish now"
    Then the canvas should show "Publish now"
    And the address should keep the arg "label" as "Publish now"
    When I set the control "variant" to "danger"
    Then the "Publish now" button in the canvas should have the style "background-color" of "rgb(176, 32, 32)"
    When I set the control "size" to "large"
    Then the "Publish now" button in the canvas should have the style "font-size" of "16px"
    When I set the control "disabled" to "true"
    Then the "Publish now" button in the canvas should be disabled
    When I reset the controls
    Then the canvas should show "Save changes"
    And the "Save changes" button in the canvas should be enabled
    And the address should keep no args

  Scenario: A range and a colour control
    Given I open the story "Default" of "Badge"
    Then the controls should be "label, count, backgroundColor, color"
    When I set the control "count" to "12"
    Then the canvas should show "12"
    When I set the control "backgroundColor" to "rgb(176, 32, 32)"
    Then the "Messages" text in the canvas should have the style "background-color" of "rgb(176, 32, 32)"

  Scenario: Args in the address set the controls
    Given I open the story "Primary" of "Button" with the args "label:Publish now;variant:danger"
    Then the canvas should show "Publish now"
    And the control "label" should be "Publish now"
    And the control "variant" should be "danger"
    And the address should keep the arg "variant" as "danger"

  Scenario: The actions log the callbacks of the story
    Given I open the story "Primary" of "Components/Button"
    Then the actions should log nothing
    When I click the "Save changes" button in the canvas
    Then the actions should log "onClick" 1 time
    And the addon panel should have the tab "Actions" with the count 1
    When I click the "Save changes" button in the canvas
    Then the actions should log "onClick" 2 times
    When I clear the actions
    Then the actions should log nothing
