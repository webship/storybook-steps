@must-fail
Feature: Assertions that must fail
  Each scenario asserts what the test workshop is not, at its last step. tests/check-must-fail.js runs them and checks
  that each one fails with the message of its description and a hint, so that a step that would pass anywhere is
  caught. They only read the workshop.

  Scenario: A component the sidebar does not list
    Fails with: Expected the sidebar to list "Modal" under "Components". It lists "Alert", "Badge", "Button" under "Components".
    Given I open the component workshop
    Then the sidebar should list "Modal" under "Components"

  Scenario: A component that does not exist
    Fails with: The workshop has no component or page "Modal".
    Given I open the component workshop
    When I open the story "Primary" of "Modal"

  Scenario: A story that a component does not have
    Fails with: "Components/Button" has no story "Huge". It has "Primary", "Secondary", "Danger", "Disabled".
    Given I open the component workshop
    When I open the story "Huge" of "Button"

  Scenario: The sidebar lists a component
    Fails with: Expected the sidebar not to list "Button" under "Components", but it does
    Given I open the component workshop
    Then the sidebar should not list "Button" under "Components"

  Scenario: The entries of a component in another order
    Fails with: Expected "Components/Button" to list "Docs", "Danger", "Primary", "Secondary", "Disabled" in the sidebar, in that order.
    Given I open the component workshop
    Then the sidebar should list the entries "Docs, Danger, Primary, Secondary, Disabled" of "Button"

  Scenario: A collapsed component is not expanded
    Fails with: Expected "Forms/Login form" to be expanded in the sidebar, but it is collapsed.
    Given I open the story "Primary" of "Components/Button"
    Then "Login form" should be expanded in the sidebar

  Scenario: Another story is open
    Fails with: Expected the story "Secondary" of "Components/Button" to be open, but the workshop shows the story "Primary" of "Components/Button".
    Given I open the story "Primary" of "Components/Button"
    Then the story "Secondary" of "Button" should be open

  Scenario: The search finds what is there
    Fails with: Expected the sidebar search to find nothing, but it found "Low Contrast".
    Given I open the component workshop
    When I search the sidebar for "contrast"
    Then the sidebar search should find nothing

  Scenario: The canvas shows another text
    Fails with: Expected the canvas to show "Publish now". It shows "Save changes".
    Given I open the story "Primary" of "Components/Button"
    Then the canvas should show "Publish now"

  Scenario: The canvas has no such button
    Fails with: The canvas shows no button "Delete". It shows the buttons "Save changes".
    Given I open the story "Primary" of "Components/Button"
    Then the canvas should have the button "Delete"

  Scenario: An enabled button is not disabled
    Fails with: Expected the "Save changes" button in the canvas to be disabled, but it is enabled.
    Given I open the story "Primary" of "Components/Button"
    Then the "Save changes" button in the canvas should be disabled

  Scenario: A style the button does not have
    Fails with: Expected the "Save changes" button in the canvas to have "background-color" of "rgb(176, 32, 32)", but it has "rgb(22, 82, 160)".
    Given I open the story "Primary" of "Components/Button"
    Then the "Save changes" button in the canvas should have the style "background-color" of "rgb(176, 32, 32)"

  Scenario: A story that renders shows no error
    Fails with: Expected the canvas to show the error "Couldn't find story matching", but it shows a rendered story.
    Given I open the story "Primary" of "Components/Button"
    Then the canvas should show the error "Couldn't find story matching"

  Scenario: The default background is not dark
    Fails with: Expected the canvas background "rgb(51, 51, 51)", but it is
    Given I open the story "Primary" of "Components/Button"
    Then the canvas background should be "rgb(51, 51, 51)"

  Scenario: A switch of the toolbar that is off
    Fails with: Expected "Outline tool" to be on, but it is off.
    Given I open the story "Primary" of "Components/Button"
    Then the "Outline tool" should be on in the toolbar

  Scenario: A control with another value
    Fails with: Expected the control "variant" to be "danger", but it is "primary".
    Given I open the story "Primary" of "Components/Button"
    Then the control "variant" should be "danger"

  Scenario: A control the story does not have
    Fails with: The controls panel has no control "color". It has "label", "variant", "size", "disabled", "onClick".
    Given I open the story "Primary" of "Components/Button"
    When I set the control "color" to "red"

  Scenario: An option a control does not offer
    Fails with: The control "variant" has no option "ghost". It has "primary", "secondary", "danger".
    Given I open the story "Primary" of "Components/Button"
    When I set the control "variant" to "ghost"

  Scenario: The address carries no args
    Fails with: Expected the address to keep the arg "label" as "Publish now", but its args are "(none)".
    Given I open the story "Primary" of "Components/Button"
    Then the address should keep the arg "label" as "Publish now"

  Scenario: Nothing was clicked, so no action is logged
    Fails with: Expected the actions to log "onClick". They log nothing.
    Given I open the story "Primary" of "Components/Button"
    Then the actions should log "onClick"

  Scenario: The play function passes
    Fails with: Expected the interactions to fail, but their status is "Pass"
    Given I open the story "Signed In" of "Login form"
    Then the interactions should fail

  Scenario: A step the play function does not have
    Fails with: Expected the interactions to list the step "Sign out".
    Given I open the story "Signed In" of "Login form"
    Then the interactions should list the step "Sign out"

  Scenario: A story without violations
    Fails with: Expected the accessibility checks to find 1 violations, but they find 0
    Given I open the story "Primary" of "Components/Button"
    Then the accessibility checks should find 1 violation

  Scenario: A rule that is not a violation
    Fails with: Expected the accessibility checks to report the violation "Color contrast". The Violations list holds (none).
    Given I open the story "Primary" of "Components/Button"
    Then the accessibility checks should report the violation "Color contrast"

  Scenario: An addon that is not installed
    Fails with: The addon panel has no tab "Measure". It has "Controls", "Actions", "Interactions",
    Given I open the story "Primary" of "Components/Button"
    Then the addon panel should have the tab "Measure"

  Scenario: The docs page has another title
    Fails with: Expected the docs page to have the title "Card", but its title is "Button".
    Given I open the docs page of "Button"
    Then the docs page should have the title "Card"

  Scenario: The args table in another order
    Fails with: Expected the args table to list "variant", "label", in that order. It lists "label", "variant", "size", "disabled", "onClick".
    Given I open the docs page of "Button"
    Then the args table should list "variant, label"

  Scenario: A default the args table does not show
    Fails with: The args table shows the default "'medium'" for "size", not "'large'".
    Given I open the docs page of "Button"
    Then the args table should show the default "'large'" for "size"

  Scenario: The index holds more stories
    Fails with: Expected the story index to hold 3 stories, but it holds 14
    Then the story index should hold 3 stories

  Scenario: A tag the story does not carry
    Fails with: The story "Primary" of "Components/Button" has the tags
    Then the story index should hold the story "Primary" of "Button" with the tag "play-fn"

  @static-build
  Scenario: The static build is not a development server
    Fails with: Expected the workshop to be served from its development server, but it is served from a static build.
    Given I open the component workshop
    Then the workshop should be served from its development server
