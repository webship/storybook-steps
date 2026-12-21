<p align="center"><img src="https://raw.githubusercontent.com/webship/storybook-steps/2.0.x/assets/logo.svg" alt="Storybook logo" width="160"></p>

# storybook-steps

[![Test](https://github.com/webship/storybook-steps/actions/workflows/test.yml/badge.svg)](https://github.com/webship/storybook-steps/actions/workflows/test.yml)

<!-- links:start -->
**Links:** [npm](https://www.npmjs.com/package/@webship-js/storybook-steps) · [GitHub](https://github.com/webship/storybook-steps) · [Issues](https://github.com/webship/storybook-steps/issues) · [Changelog](https://github.com/webship/storybook-steps/blob/2.0.x/CHANGELOG.md) · [Webship-js](https://webship.co/docs/webship-js/2.0.x)
<!-- links:end -->

Cucumber step definitions for testing component workshops built with Storybook, with
[webship-js](https://webship.co/docs/webship-js/2.0.x), a BDD browser automation harness built on Playwright and
Cucumber-js. A workshop is two pages in one: the manager (the sidebar, the toolbar and the addon panel) and the canvas,
a frame that renders one story or one docs page at a time. Whatever the components, every workshop has the same parts,
so the pack covers them:

- **the sidebar**: the tree of groups, components, docs pages and stories, expanding and collapsing it, the open entry,
  and the search with its results;
- **opening a story or a docs page**: by its address (with args in it, the way a shared link carries them) or through
  the tree, and the title of the tab;
- **the canvas**: the text, buttons, headings and fields a story renders, typing and clicking in it, a style of an
  element, a story on its own page (in isolation), and the error display of a story that cannot render;
- **the toolbar**: reload the story, the backgrounds, the viewports, and the switches of the grid, the outline and the
  measure, with the choices the address keeps;
- **the controls**: the args of a story (text, select, radio, boolean, range, colour), changing them, the story
  rendered again, the args the address keeps, required args, and "Reset controls";
- **the actions** the story's callbacks log, **the interactions** of its play function (pass or fail, its steps,
  "Rerun"), and **the accessibility checks** (violations, passes, the rules they report);
- **the docs page**: its title and description, its stories, the args table (descriptions, defaults, required props)
  and the code of a story;
- **the story index and the build**: the titles and stories the index holds with their tags, whether the workshop is a
  static build or the development server, and every story rendered once without an error.

Every step waits on the workshop's own signals: the canvas shows its loaders (`.sb-preparing-story`,
`.sb-preparing-docs`) until the story has rendered, and marks its body as rendered or as showing the error display; a
step reads those, twice in a row, before it reads the page. The accessibility steps wait for the checks to finish (the
counts stay the same). No step waits on the clock, and none waits for the network to go quiet.

No step phrase names the tool: a scenario reads `When I set the control "variant" to "danger"` and `Then the
accessibility checks should find 1 violation`.

Storybook is under the MIT licence. The pack's test workshop (in [`site/`](site)) is our own: four small components
(a button, an alert, a badge and a sign-in form) with their stories, play functions and comments, and a docs page of
its own, on the docs and accessibility addons.

CI builds that workshop with [DDEV](https://ddev.com) on the runner, as a static build on Node.js 24 and 26 and on the
release before (10.6), and as the development server; it runs the whole suite twice and checks that the story index is
the same after each run, then runs the assertions that must fail. See [The test workshop](#the-test-workshop) and
[`.github/workflows/test.yml`](.github/workflows/test.yml).

## The first page

A workshop has no accounts: a scenario starts by opening it, or a story of it.

| Step | What it does |
| --- | --- |
| `Given I open the component workshop` | Opens the home of the workshop (`launchUrl`) and waits for its first entry and the sidebar |
| `Given I open the story "Primary" of "Components/Button"` | Opens a story by its address and waits until it has rendered; a component is named by its title or its last part ("Button") |
| `Given I open the docs page of "Button"` | The docs page of a component, or a page of its own ("Introduction") |
| `Given I open the story "Primary" of "Button" with the args "label:Publish now"` | A story with args in its address |
| `When I select the story "Secondary" of "Button" in the sidebar` | The same through the tree, the way a person does |
| `Then the story "Primary" of "Button" should be open` | The address, the selected row of the sidebar and the rendered canvas |

```gherkin
Scenario: The workshop opens on its first page
  Given I open the component workshop
  Then the docs page of "Introduction" should be open
  And the sidebar should list "Button" under "Components"
  When I select the story "Secondary" of "Components/Button" in the sidebar
  Then the canvas should show "Cancel"
```

## From nothing to a green run

What the machine needs: git and Node.js 24 or later with npm; for the container way, Docker and
[DDEV](https://ddev.com) too. The workshop runs in one DDEV project (one web container with Node.js 24, capped at 1 GB:
the static build needs about 400 MB, the server about 60 MB), or on this machine's Node.js.

**1. The workshop.** Each way makes the same workshop: the test workshop of the pack on the release 11.0.7, built as a
static build and served. There are no accounts.

The pack's own build script (the one CI runs) makes it in a DDEV project:

```bash
git clone https://github.com/webship/storybook-steps.git
SITE_DIR="$PWD/workshop" storybook-steps/.github/scripts/build-ddev-site.sh
```

The workshop answers at `https://storybooksteps.ddev.site`. Without containers, the same script builds and serves it
with this machine's Node.js (the server keeps running; its process id is in `workshop/workshop.pid`):

```bash
SITE_DIR="$PWD/workshop" SERVE=host PORT=6006 storybook-steps/.github/scripts/build-ddev-site.sh
```

That workshop answers at `http://127.0.0.1:6006`. `MODE=dev` serves the development server instead of a static build.

In the [Webship Workspace](https://github.com/webship/workspace) (container-based, DDEV by default), its plugin for this
tool builds the same workshop in a sites folder and wires this pack into the testing setup of the site. A new workspace
has the `dev/` sites folder:

```bash
bash core/scripts/plugins.sh --require @webship.co/workspace-storybook --with-needs
bash core/scripts/plugins.sh --activate storybook --with-needs
bash core/scripts/plugins.sh --install storybook
bash dev/cmd-storybook-project.sh storybooksite --install
bash dev/cmd-tools-testing.sh storybooksite --run
```

That workshop answers at `https://storybooksite.ddev.site`.

**2. A test project.**

```bash
mkdir workshop-tests && cd workshop-tests
npm init -y
npm install --save-dev webship-js @webship-js/storybook-steps
npx init-webship-js
```

**3. `cucumber.js`.** Add the pack's step definitions after webship-js's own, and give the world its address:

```javascript
requireModule: ['tsx/cjs'],
require: [
  'node_modules/webship-js/tests/step-definitions/**/*.js',
  'node_modules/@webship-js/storybook-steps/tests/step-definitions/**/*.js',
],
// The pack's features hold one check for a static build (@static-build) and one for a development server
// (@dev-server): leave out the one that is not yours ("and not @static-build" against `storybook dev`).
tags: process.env.CUCUMBER_TAGS || 'not @wip and not @must-fail and not @dev-server',
worldParameters: {
  launchUrl: process.env.LAUNCH_URL || 'https://storybooksteps.ddev.site',
  // A workshop has no accounts.
  users: {},
  // The ceilings of the waits, in ms (webship-js's waitBudget; WEBSHIP_WAIT_STEP wins): each check of the pack waits
  // up to step, or minWaitTime.page when that is longer.
  timeouts: { lookup: 5000, step: 10000, page: 30000 },
  // … webship-js's own parameters (minWaitTime, screenshot …)
},
```

Browser console noise: the workshop logs one error for a story id that does not exist; the scenario about it carries
`@js-off`. Nothing else is left out. This repository's own [`cucumber.js`](cucumber.js) is a whole example.

**4. A feature.** Copy one of the pack's features (they ship in
`node_modules/@webship-js/storybook-steps/tests/features/`) into your `tests/features/`, or write one:

```gherkin
Feature: The button
  Scenario: A control changes the button
    Given I open the story "Primary" of "Components/Button"
    When I set the control "label" to "Publish now"
    Then the canvas should show "Publish now"
    And the address should keep the arg "label" as "Publish now"
    When I set the control "disabled" to "true"
    Then the "Publish now" button in the canvas should be disabled
```

**5. Run.** Set `LAUNCH_URL` to the workshop's address (the default is the build script's), and run:

```bash
LAUNCH_URL=https://storybooksteps.ddev.site npx cucumber-js
LAUNCH_URL=http://127.0.0.1:6006 npx cucumber-js                  # the workshop served without containers
LAUNCH_URL=https://storybooksite.ddev.site npx cucumber-js         # the Workspace's workshop
npx cucumber-js tests/features/controls.feature                   # one feature
CUCUMBER_TAGS=@docs npx cucumber-js                               # one tag
```

The pack's features are written for its test workshop (its components and stories). For your own workshop, write the
same steps with your components' titles, stories and args; the build feature's counts are those of the test workshop.

## Install

```bash
npm install --save-dev webship-js @webship-js/storybook-steps
```

Then add its steps to `cucumber.js`, after those of webship-js, as in [From nothing to a green run](#from-nothing-to-a-green-run).

In the [Webship Workspace](https://webship.co/docs/webship-workspace/1.0.x) (container-based, DDEV by default), the
[`@webship.co/workspace-storybook`](https://github.com/webship/workspace-storybook) plugin builds a workshop and wires
this pack into its tests: see [its Install section](https://github.com/webship/workspace-storybook#install).

## Steps

Each step's JSDoc in [`tests/step-definitions/`](tests/step-definitions) gives five ways to write it and what it says
when it fails.

### The sidebar

| Step | What it checks or does |
| --- | --- |
| `Then the sidebar should list "Button" under "Components"` / `should not list …` | A row of the tree, at the top or under a group |
| `Then the sidebar should list the entries "Docs, Primary, Secondary" of "Button"` | The docs page and stories of a component, in order |
| `When I expand "Components/Alert" in the sidebar` / `collapse …` | Opens or closes a group or a component |
| `Then "Login form" should be expanded in the sidebar` / `collapsed` | Its state |
| `Then "Button" should have 4 stories` | Read in the story index |
| `When I search the sidebar for "badge"` / `When I clear the sidebar search` | The search box ("Find components") |
| `Then the sidebar search should find "Badge" in "Components"` / `should find nothing` | Its results |
| `When I open the search result "Badge"` | Opens a result |
| `Then the workshop title should be "Components / Button - Primary"` | The title of the browser tab |

### The canvas and the toolbar

| Step | What it checks or does |
| --- | --- |
| `Then the canvas should show "Save changes"` / `should not show …` | Text the story renders |
| `Then the canvas should have the button "Sign in"` / `should not have …` | An element by its role (button, link, heading, textbox, checkbox, alert, status, img) and name |
| `When I click the "Sign in" button in the canvas` / `When I fill in "User name" with "editor" in the canvas` | Acting in the story |
| `Then the "Save changes" button in the canvas should be disabled` / `enabled` | A button's state |
| `Then the "Delete" button in the canvas should have the style "background-color" of "rgb(176, 32, 32)"` | A computed style of a button, heading or text |
| `When I open the story in isolation` / `Then the story "Danger" of "Button" should show in isolation` | The story on its own page |
| `When I open the story id "components-button--nope"` / `Then the canvas should show the error "Couldn't find story matching"` / `should show no error` | The error display |
| `When I reload the story` | The "Reload story" tool |
| `When I choose the background "dark" in the toolbar` / `the viewport "Small mobile"` | A menu of the toolbar |
| `Then the canvas background should be "rgb(51, 51, 51)"` / `Then the canvas should be 320 by 568 pixels` | What it changed |
| `When I turn on the "Outline tool" in the toolbar` / `Then the "Outline tool" should be on in the toolbar` / `Then the "Viewport size" should show "Small mobile" in the toolbar` | The switches and menus |
| `Then the address should keep the global "backgrounds.value" as "dark"` | The choice the address keeps |

### Controls, actions, interactions and accessibility

| Step | What it checks or does |
| --- | --- |
| `When I open the "Controls" panel` / `Then the addon panel should have the tab "Interactions" with the count 5` | The tabs of the addon panel and their counts |
| `When I hide the addon panel` / `show` / `Then the addon panel should be hidden` | The panel itself |
| `Then the controls should be "label, variant, size, disabled, onClick"` | The controls of a story, in order |
| `When I set the control "variant" to "danger"` | Text, number, range, colour, select, radio, and boolean ("true"/"false") controls |
| `Then the control "label" should be "Publish now"` / `should be required` / `should offer "small, medium, large"` | A control's value, mark and options |
| `When I reset the controls` | "Reset controls" |
| `Then the address should keep the arg "label" as "Publish now"` / `should keep no args` | The args in the address |
| `Then the actions should log "onClick" 2 times` / `should log nothing` / `When I clear the actions` | The actions log |
| `Then the interactions should pass` / `fail` | The status of the play function |
| `Then the interactions should list the step "Sign in" as passed` / `When I rerun the interactions` | Its steps |
| `Then the accessibility checks should find 1 violation` / `6 passes` / `0 inconclusive` | The counts of the checks |
| `Then the accessibility checks should report the violation "Color contrast"` | A rule, by the title the panel shows |

### Docs pages, the story index and the build

| Step | What it checks or does |
| --- | --- |
| `Then the docs page should have the title "Button"` / `should show "A button for …"` | The page |
| `Then the docs page should show the stories "Primary, Secondary, Danger, Disabled"` | Its stories, in order |
| `Then the args table should list "label, variant, size"` | The props documented |
| `Then the args table should describe "label" as "…"` / `show the default "'medium'" for "size"` / `mark "label" as required` | A row |
| `When I show the code of the story "Danger" on the docs page` / `Then the code on the docs page should contain "…"` | The code of a story |
| `Then the story index should hold 14 stories` / `5 docs pages` | The index (`index.json`) |
| `Then the story index should hold the story "Signed In" of "Login form" with the tag "play-fn"` / `should not hold …` | An entry and its tags |
| `Then the story index should list the titles "…"` | Its titles, in order |
| `Then the workshop should be served from a static build` / `from its development server` | The kind of build |
| `Then every story should render without an error` | Each story on its own page, once |

## Rules of a suite

- **The suite only reads the workshop.** A control, a tool or the actions log changes only what the browser keeps (the
  address and the browser's storage), and each scenario starts with a fresh browser.
- **Name components by their title** ("Components/Button") or the last part of it when only one has it ("Button"), and
  stories by the name the sidebar shows ("Signed In" for the export `SignedIn`).
- **A static build is what a team publishes**: CI proves it on two releases, and the development server once.

## What the workshop does that a suite meets

- The manager keeps the args a control changed and the choices of the toolbar in the address (`args=`, `globals=`),
  so a link shares them; a boolean arg written into a link by hand (`args=disabled:!true`) did not reach the story on
  11.0.7: set a boolean with its control.
- A boolean control the story does not set shows "Set boolean" until it is pressed; the step presses it first.
- The panel keeps the panels of its other tabs in the page, hidden; the steps read the one that shows.
- An empty search box that keeps the focus lists the recently opened entries; clearing the search closes that list.
- A play function runs when its story opens, and its calls of the story's callbacks show in the actions log too.
- The accessibility checks run after the story has rendered and follow its args and its background.
- A story id that does not exist shows the error display in the canvas ("Couldn't find story matching …") and logs an
  error in the console.

## The test workshop

The build script [`.github/scripts/build-ddev-site.sh`](.github/scripts/build-ddev-site.sh) makes the workshop in a
DDEV project of type `generic` (the tool has no DDEV type of its own), with no database container, the web container
capped at 1 GB; or, with `SERVE=host`, on this machine's Node.js:

1. the test workshop of [`site/`](site): the components Button, Alert, Badge and Login form, each with its stories
   (14 in all), the comments that document their props, three play functions (Alert "Dismissed", Login form "Signed
   In" and "Missing Password"), one story with a contrast problem on purpose (Badge "Low Contrast"), and the docs page
   "Introduction";
2. the tool and its docs and accessibility addons pinned to one release (`STORYBOOK_VERSION`, 11.0.7 by default), the
   components on React 19 and Vite 8, telemetry off;
3. `storybook build`, served by [`site/serve.mjs`](site/serve.mjs) (Node.js only, no package) as a daemon of the web
   container on port 6006 (the router sends the project's address to it); or `storybook dev` with `MODE=dev`.

The test workshop ships in the npm package too (`site/`): the Webship Workspace's builder takes it from there.

Settings: `PROJECT_NAME`, `SITE_DIR`, `STORYBOOK_VERSION`, `MODE`, `SERVE`, `PORT`, `MEMORY_LIMIT`, `START_LOCK`;
`COUNTS_ONLY=1` prints the story index.

## Not covered

- Composition (other workshops shown in the sidebar by reference), the tag filters of the sidebar, and the test
  runner and coverage the testing addon adds (it needs its own browser runtime).
- Addons beyond the ones a new workshop starts with (docs, accessibility, and the built-in controls, actions,
  interactions, backgrounds, viewports, outline, grid and measure).
- Object and array controls (the JSON editor), date controls, and file controls.
- Other renderers: the steps read what the manager draws, so they hold on any, but CI proves React with Vite only.

## Licence

MIT, see [LICENSE](LICENSE).

---

Logo: the Storybook icon from [Simple Icons](https://simpleicons.org) 16.37.0 (its licence for this icon: MIT, from the
Storybook brand repository), filled with the brand colour the set lists (#FF4785).
