'use strict';

// The canvas and its toolbar: what a story renders in the canvas frame (its
// text, its buttons, its fields, a style of an element), acting in it, a story
// in isolation (its own page, without the manager), a story that cannot
// render, and the tools over the canvas (reload, backgrounds, viewports and
// the switches of the grid, the outline and the measure).

const { When, Then } = require('@cucumber/cucumber');
const { gotoUrl, friendly, isTimeout } = require('webship-js/tests/step-definitions/webship');
const {
  PREVIEW,
  budget,
  clean,
  listed,
  same,
  holds,
  siteUrl,
  eventually,
  findEntry,
  previewState,
  previewFrame,
  managerState,
  settled,
  onWorkshop,
  openedEntry,
  entryName,
  isolated,
  canvasText,
  canvasElement,
  canvasField,
  toolbarItem,
  toolbarItems,
  chooseToolbarOption,
} = require('./workshop-helpers');

/**
 * The canvas shows a text (the rendered story, or the docs page when one is open).
 *
 * Example #1: Then the canvas should show "Save changes"
 * Example #2: And the canvas should show "Welcome, editor."
 * Example #3: Then the canvas should show "The alert is closed."
 * Example #4: And the canvas should show "Messages"
 * Example #5: Then the canvas should show "Enter your user name and password."
 */
Then(/^the canvas should show "([^"]*)"$/, async function (text) {
  await settled(this);
  await eventually(this, () => canvasText(this), (got) => holds(got, text), (got) => ({
    message: `Expected the canvas to show "${text}". It shows "${clean(got).slice(0, 200)}".`,
    hint: 'The canvas shows the story that is open; a change of a control renders it again.',
  }));
});

/**
 * The canvas does not show a text (any more).
 *
 * Example #1: Then the canvas should not show "Save changes"
 * Example #2: And the canvas should not show "Unsaved changes"
 * Example #3: Then the canvas should not show "Welcome, editor."
 * Example #4: But the canvas should not show "Enter your user name and password."
 * Example #5: Then the canvas should not show "3"
 */
Then(/^the canvas should not show "([^"]*)"$/, async function (text) {
  await settled(this);
  await eventually(this, () => canvasText(this), (got) => !holds(got, text), (got) => ({
    message: `Expected the canvas not to show "${text}", but it shows "${clean(got).slice(0, 200)}".`,
    hint: 'The canvas shows the story that is open with its current args.',
  }));
});

/**
 * An element of the canvas with a role and a name (a button, a link, a
 * heading, a text box, an alert…), visible.
 *
 * Example #1: Then the canvas should have the button "Save changes"
 * Example #2: And the canvas should have the heading "Sign in"
 * Example #3: Then the canvas should have the button "Close the alert"
 * Example #4: And the canvas should have the textbox "User name"
 * Example #5: Then the canvas should have the heading "Changes saved"
 */
Then(/^the canvas should have the (button|link|heading|textbox|checkbox|alert|status|img) "([^"]*)"$/, async function (role, name) {
  await settled(this);
  await canvasElement(this, role, name);
});

/**
 * No element of the canvas has this role and name.
 *
 * Example #1: Then the canvas should not have the button "Close the alert"
 * Example #2: And the canvas should not have the heading "Changes saved"
 * Example #3: Then the canvas should not have the button "Delete"
 * Example #4: But the canvas should not have the link "Sign out"
 * Example #5: Then the canvas should not have the heading "Unsaved changes"
 */
Then(/^the canvas should not have the (button|link|heading|textbox|checkbox|alert|status|img) "([^"]*)"$/, async function (role, name) {
  await settled(this);
  const { canvas } = require('./workshop-helpers');
  const element = canvas(this).getByRole(role, { name, exact: true });
  await eventually(this, () => element.count(), (n) => n === 0, (n) => ({
    message: `Expected the canvas not to have the ${role} "${name}", but it has ${n}.`,
    hint: 'The canvas renders the story with its current args: a control may bring the element back.',
  }));
});

/**
 * Click a button (or a link) of the story in the canvas.
 *
 * Example #1: When I click the "Sign in" button in the canvas
 * Example #2: And I click the "Close the alert" button in the canvas
 * Example #3: When we click the "Save changes" button in the canvas
 * Example #4: And I click the "Delete" button in the canvas
 * Example #5: When I click the "Cancel" button in the canvas
 */
When(/^(I |we )*click the "([^"]*)" (button|link) in the canvas$/, async function (pronounCase, name, role) {
  await settled(this);
  const element = await canvasElement(this, role, name);
  await element.click();
});

/**
 * Type in a field of the story in the canvas, found by its label.
 *
 * Example #1: When I fill in "User name" with "editor" in the canvas
 * Example #2: And I fill in "Password" with "a password" in the canvas
 * Example #3: When we fill in "User name" with "administrator" in the canvas
 * Example #4: And I fill in "Password" with "" in the canvas
 * Example #5: When I fill in "User name" with "viewer" in the canvas
 */
When(/^(I |we )*fill in "([^"]*)" with "([^"]*)" in the canvas$/, async function (pronounCase, label, value) {
  await settled(this);
  const field = await canvasField(this, label);
  await field.fill(value);
});

/**
 * Whether a button of the canvas can be pressed.
 *
 * Example #1: Then the "Save changes" button in the canvas should be disabled
 * Example #2: And the "Save changes" button in the canvas should be enabled
 * Example #3: Then the "Delete" button in the canvas should be enabled
 * Example #4: And the "Sign in" button in the canvas should be enabled
 * Example #5: Then the "Cancel" button in the canvas should be disabled
 */
Then(/^the "([^"]*)" button in the canvas should be (enabled|disabled)$/, async function (name, state) {
  await settled(this);
  const element = await canvasElement(this, 'button', name);
  await eventually(this, () => element.isDisabled(), (disabled) => disabled === (state === 'disabled'), (disabled) => ({
    message: `Expected the "${name}" button in the canvas to be ${state}, but it is ${disabled ? 'disabled' : 'enabled'}.`,
    hint: 'A control (a boolean arg) can change it: check the args of the story.',
  }));
});

/**
 * A computed style of a button, a heading or a text of the canvas, as the
 * browser reports it ("rgb(22, 82, 160)", "16px").
 *
 * Example #1: Then the "Save changes" button in the canvas should have the style "background-color" of "rgb(22, 82, 160)"
 * Example #2: And the "Delete" button in the canvas should have the style "background-color" of "rgb(176, 32, 32)"
 * Example #3: Then the "Save changes" button in the canvas should have the style "font-size" of "16px"
 * Example #4: And the "Messages" text in the canvas should have the style "color" of "rgb(255, 255, 255)"
 * Example #5: Then the "Sign in" heading in the canvas should have the style "font-weight" of "700"
 */
Then(/^the "([^"]*)" (button|heading|text) in the canvas should have the style "([^"]*)" of "([^"]*)"$/, async function (name, kind, property, value) {
  await settled(this);
  const { canvas } = require('./workshop-helpers');
  let element;
  if (kind === 'text') {
    // The innermost element that holds the text (a badge holds its count beside its word).
    element = canvas(this).locator('*').filter({ hasText: name }).last();
    await element.waitFor({ state: 'visible', timeout: budget(this) }).catch((error) => {
      if (!isTimeout(error)) throw error;
      throw friendly({ message: `The canvas shows no text "${name}".`, hint: 'Name a text as it shows in the story.' });
    });
  } else {
    element = await canvasElement(this, kind, name);
  }
  await eventually(this, () => element.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property), (got) => clean(got) === clean(value), (got) => ({
    message: `Expected the "${name}" ${kind} in the canvas to have "${property}" of "${value}", but it has "${got}".`,
    hint: 'The browser reports colours as rgb() and sizes in px.',
  }));
});

/**
 * Open the story that is open, in isolation: its own page (iframe.html)
 * without the sidebar, the toolbar or the panel, as the "Open in isolation
 * mode" tool does.
 *
 * Example #1: When I open the story in isolation
 * Example #2: And I open the story in isolation
 * Example #3: When we open the story in isolation
 * Example #4: Then I open the story in isolation
 * Example #5: And we open the story in isolation
 */
When(/^(I |we )*open the story in isolation$/, async function (pronounCase) {
  await onWorkshop(this);
  const entry = await openedEntry(this);
  if (!entry || entry.type !== 'story') {
    throw friendly({ message: `Only a story opens in isolation; the workshop shows ${entryName(entry)}.`, hint: 'Open a story first.' });
  }
  await gotoUrl(this.page, siteUrl(this, `/iframe.html?id=${entry.id}&viewMode=story`));
  await settled(this);
});

/**
 * The story shows on its own page, without the manager.
 *
 * Example #1: Then the story "Primary" of "Button" should show in isolation
 * Example #2: And the story "Signed In" of "Login form" should show in isolation
 * Example #3: Then the story "Default" of "Badge" should show in isolation
 * Example #4: And the story "Info" of "Alert" should show in isolation
 * Example #5: Then the story "Danger" of "Components/Button" should show in isolation
 */
Then(/^the story "([^"]*)" of "([^"]*)" should show in isolation$/, async function (name, title) {
  const entry = await findEntry(this, title, name, 'story');
  const id = isolated(this) ? new URL(this.page.url()).searchParams.get('id') : null;
  if (id !== entry.id) {
    throw friendly({ message: `Expected ${entryName(entry)} on its own page, but the browser shows ${this.page.url()}.`, hint: 'Open the story in isolation first.' });
  }
  await settled(this);
  const sidebar = await this.page.locator('#storybook-explorer-tree').count();
  if (sidebar) throw friendly({ message: 'The page of the story in isolation shows the sidebar.', hint: 'A story in isolation is iframe.html, the canvas alone.' });
});

/**
 * The canvas shows the error display of the workshop: a story that does not
 * exist, or one that threw while rendering.
 *
 * Example #1: Then the canvas should show the error "Couldn't find story matching"
 * Example #2: And the canvas should show the error "components-button--nope"
 * Example #3: Then the canvas should show the error "Couldn't find story"
 * Example #4: And the canvas should show the error "failed to render"
 * Example #5: Then the canvas should show the error "matching 'forms-login-form--gone'"
 */
Then(/^the canvas should show the error "([^"]*)"$/, async function (text) {
  await settled(this);
  await eventually(this, () => previewState(this), (s) => s && s.mode === 'error' && holds(s.error, text), (s) => ({
    message: s && s.mode === 'error'
      ? `The canvas shows an error, but not "${text}": "${clean(s.error).slice(0, 200)}".`
      : `Expected the canvas to show the error "${text}", but it shows ${s ? `a ${s.story ? 'rendered story' : (s.docs ? 'docs page' : 'blank canvas')}` : 'nothing'}.`,
    hint: 'The error display replaces the story when the story is missing or throws.',
  }));
});

/**
 * The canvas renders the story without the error display.
 *
 * Example #1: Then the canvas should show no error
 * Example #2: And the canvas should show no error
 * Example #3: Then the canvas should show no error
 * Example #4: But the canvas should show no error
 * Example #5: And the canvas should show no error
 */
Then(/^the canvas should show no error$/, async function () {
  const s = await settled(this);
  if (s.preview.mode === 'error') {
    throw friendly({ message: `The canvas shows an error: "${clean(s.preview.error).slice(0, 200)}".`, hint: 'Open the story in the browser and read the console: the component threw, or the story does not exist.' });
  }
});

/**
 * Open a story by an id that may not exist, to check the error display
 * ("components-button--nope").
 *
 * Example #1: When I open the story id "components-button--nope"
 * Example #2: And I open the story id "forms-login-form--gone"
 * Example #3: When we open the story id "components-badge--default"
 * Example #4: Given I open the story id "components-alert--info"
 * Example #5: When I open the story id "nothing--here"
 */
When(/^(I |we )*open the story id "([^"]*)"$/, async function (pronounCase, id) {
  await gotoUrl(this.page, siteUrl(this, `/?path=/story/${id}`));
  await settled(this);
});

/**
 * Reload the story with the toolbar's "Reload story" tool: it renders again,
 * with its args kept and its play function run again.
 *
 * Example #1: When I reload the story
 * Example #2: And I reload the story
 * Example #3: When we reload the story
 * Example #4: Then I reload the story
 * Example #5: And we reload the story
 */
When(/^(I |we )*reload the story$/, async function (pronounCase) {
  await onWorkshop(this);
  const { locator } = await toolbarItem(this, 'Reload story');
  await locator.click();
  await settled(this);
});

/**
 * Choose an option of a toolbar menu: a background of the canvas, a viewport
 * size.
 *
 * Example #1: When I choose the background "dark" in the toolbar
 * Example #2: And I choose the viewport "Small mobile" in the toolbar
 * Example #3: When we choose the viewport "Tablet" in the toolbar
 * Example #4: And I choose the background "light" in the toolbar
 * Example #5: When I choose the viewport "Reset viewport" in the toolbar
 */
When(/^(I |we )*choose the (background|viewport) "([^"]*)" in the toolbar$/, async function (pronounCase, tool, option) {
  await onWorkshop(this);
  await chooseToolbarOption(this, tool === 'background' ? 'Preview background' : 'Viewport size', option);
  await settled(this);
});

/**
 * The background of the canvas, as the browser reports it.
 *
 * Example #1: Then the canvas background should be "rgb(51, 51, 51)"
 * Example #2: And the canvas background should be "rgb(255, 255, 255)"
 * Example #3: Then the canvas background should be "rgba(0, 0, 0, 0)"
 * Example #4: And the canvas background should be "rgb(248, 248, 248)"
 * Example #5: Then the canvas background should be "rgb(51, 51, 51)"
 */
Then(/^the canvas background should be "([^"]*)"$/, async function (value) {
  await settled(this);
  const read = async () => {
    const frame = await previewFrame(this);
    return frame ? frame.evaluate(() => getComputedStyle(document.body).backgroundColor).catch(() => '') : '';
  };
  await eventually(this, read, (got) => clean(got) === clean(value), (got) => ({
    message: `Expected the canvas background "${value}", but it is "${got}".`,
    hint: 'The background tool colours the body of the canvas frame; its options come from the backgrounds of the workshop.',
  }));
});

/**
 * The width (and height) of the canvas frame in CSS pixels, as a viewport sets it.
 *
 * Example #1: Then the canvas should be 320 pixels wide
 * Example #2: And the canvas should be 320 by 568 pixels
 * Example #3: Then the canvas should be 834 pixels wide
 * Example #4: And the canvas should be 414 by 896 pixels
 * Example #5: Then the canvas should be 1024 pixels wide
 */
Then(/^the canvas should be (\d+)(?: by (\d+))? pixels(?: wide)?$/, async function (width, height) {
  await settled(this);
  const read = () => this.page.locator(PREVIEW).evaluate((el) => [el.offsetWidth, el.offsetHeight]).catch(() => [0, 0]);
  await eventually(this, read, ([w, h]) => w === Number(width) && (!height || h === Number(height)), ([w, h]) => ({
    message: `Expected the canvas to be ${width}${height ? ` by ${height}` : ''} pixels, but it is ${w} by ${h}.`,
    hint: 'A viewport of the toolbar sets the size of the canvas frame; "Reset viewport" makes it fill the space again.',
  }));
});

/**
 * Turn a switch of the toolbar on or off: the grid, the outline, the measure.
 *
 * Example #1: When I turn on the "Outline tool" in the toolbar
 * Example #2: And I turn off the "Outline tool" in the toolbar
 * Example #3: When we turn on the "Grid visibility" in the toolbar
 * Example #4: And I turn on the "Measure tool" in the toolbar
 * Example #5: When I turn off the "Grid visibility" in the toolbar
 */
When(/^(I |we )*turn (on|off) the "([^"]*)" in the toolbar$/, async function (pronounCase, state, label) {
  await onWorkshop(this);
  const { item, locator } = await toolbarItem(this, label);
  if (item.kind !== 'switch') throw friendly({ message: `"${item.label}" is not a switch of the toolbar.`, hint: 'The grid, the measure and the outline tools turn on and off.' });
  if (item.on !== (state === 'on')) await locator.click();
  await eventually(this, () => toolbarItems(this), (list) => list.some((i) => i.label === item.label && i.on === (state === 'on')), () => ({
    message: `"${item.label}" did not turn ${state}.`,
    hint: 'A tool of the toolbar shows its state in aria-checked.',
  }));
});

/**
 * Whether a switch of the toolbar is on, or what a menu of the toolbar shows
 * as chosen ("Preview background" shows "dark").
 *
 * Example #1: Then the "Outline tool" should be on in the toolbar
 * Example #2: And the "Grid visibility" should be off in the toolbar
 * Example #3: Then the "Preview background" should show "dark" in the toolbar
 * Example #4: And the "Viewport size" should show "Small mobile" in the toolbar
 * Example #5: Then the "Measure tool" should be off in the toolbar
 */
Then(/^the "([^"]*)" should (?:be (on|off)|show "([^"]*)") in the toolbar$/, async function (label, state, shown) {
  await onWorkshop(this);
  await eventually(this, () => toolbarItems(this), (list) => {
    const item = list.find((i) => same(i.label, label) || clean(i.label).toLowerCase().startsWith(clean(label).toLowerCase()));
    if (!item) return false;
    return state ? item.kind === 'switch' && item.on === (state === 'on') : same(item.text, shown);
  }, (list) => {
    const item = list.find((i) => clean(i.label).toLowerCase().startsWith(clean(label).toLowerCase()));
    return {
      message: !item
        ? `The toolbar has no "${label}". It has ${listed(list.map((i) => i.label))}.`
        : (state ? `Expected "${item.label}" to be ${state}, but it is ${item.kind === 'switch' ? (item.on ? 'on' : 'off') : 'not a switch'}.` : `Expected "${label}" to show "${shown}", but it shows "${item.text || '(nothing chosen)'}".`),
      hint: 'Tools keep their state in the address (globals) while one moves between stories.',
    };
  });
});

/**
 * The address of the workshop keeps a tool's choice in its globals
 * ("backgrounds.value:dark", "outline:!true").
 *
 * Example #1: Then the address should keep the global "backgrounds.value" as "dark"
 * Example #2: And the address should keep the global "viewport.value" as "mobile1"
 * Example #3: Then the address should keep the global "outline" as "!true"
 * Example #4: And the address should keep the global "grid" as "!true"
 * Example #5: Then the address should keep the global "measureEnabled" as "!true"
 */
Then(/^the address should keep the global "([^"]*)" as "([^"]*)"$/, async function (name, value) {
  await eventually(this, () => managerState(this), (s) => s && s.globals.split(';').some((pair) => pair === `${name}:${value}`), (s) => ({
    message: `Expected the address to keep "${name}:${value}" in its globals, but they are "${s ? s.globals : ''}".`,
    hint: 'The tools of the toolbar write their choice into the globals= part of the address.',
  }));
});

module.exports = {};
