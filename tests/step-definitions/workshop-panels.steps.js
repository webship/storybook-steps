'use strict';

// The addon panel under the canvas: its tabs, the controls that change the
// args of a story (and keep them in the address), the actions log of the
// story's callbacks, the interactions of its play function, and the
// accessibility checks of what it renders.

const { When, Then } = require('@cucumber/cucumber');
const { friendly } = require('webship-js/tests/step-definitions/webship');
const {
  PANEL,
  clean,
  listed,
  same,
  holds,
  items,
  eventually,
  settled,
  onWorkshop,
  managerState,
  panelTabs,
  panelTab,
  activePanel,
  openPanel,
  controlRows,
  controlRow,
  setControl,
} = require('./workshop-helpers');

/**
 * Open a tab of the addon panel.
 *
 * Example #1: When I open the "Controls" panel
 * Example #2: And I open the "Actions" panel
 * Example #3: When we open the "Interactions" panel
 * Example #4: And I open the "Accessibility" panel
 * Example #5: When I open the "Code" panel
 */
When(/^(I |we )*open the "([^"]*)" panel$/, async function (pronounCase, name) {
  await onWorkshop(this);
  await openPanel(this, name);
});

/**
 * The addon panel has a tab, open or not, optionally with a count beside its
 * name (the number of controls, of actions, of interactions, of violations).
 *
 * Example #1: Then the addon panel should have the tab "Accessibility"
 * Example #2: And the addon panel should have the tab "Controls" with the count 4
 * Example #3: Then the addon panel should have the tab "Interactions" with the count 5
 * Example #4: And the addon panel should have the tab "Actions" with the count 1
 * Example #5: Then the addon panel should have the tab "Code"
 */
Then(/^the addon panel should have the tab "([^"]*)"(?: with the count (\d+))?$/, async function (name, count) {
  await onWorkshop(this);
  await panelTab(this, name);
  if (count === undefined || count === null) return;
  await eventually(this, () => panelTabs(this), (tabs) => tabs && tabs.some((t) => same(t.name, name) && t.count === Number(count)), (tabs) => {
    const tab = (tabs || []).find((t) => same(t.name, name));
    return {
      message: `Expected the tab "${name}" to show the count ${count}, but it shows ${tab && tab.count !== null ? tab.count : 'no count'}.`,
      hint: 'The count of a tab follows the story: its controls, the actions logged, the steps of its play function, its violations.',
    };
  });
});

/**
 * Hide or show the addon panel (the "Hide addon panel" button, or the
 * keyboard shortcut A, which also brings it back).
 *
 * Example #1: When I hide the addon panel
 * Example #2: And I show the addon panel
 * Example #3: When we hide the addon panel
 * Example #4: And we show the addon panel
 * Example #5: When I hide the addon panel
 */
When(/^(I |we )*(hide|show) the addon panel$/, async function (pronounCase, action) {
  await onWorkshop(this);
  const visible = async () => (await this.page.locator(PANEL).filter({ visible: true }).count()) > 0;
  const shown = await visible();
  if (action === 'hide' && shown) await this.page.getByRole('button', { name: 'Hide addon panel', exact: true }).first().click();
  if (action === 'show' && !shown) {
    // The shortcut goes to the manager: a click on a spot of the page (a point, as a person clicks) takes the focus
    // out of the preview frame first.
    await this.page.mouse.click(1, 1);
    await this.page.keyboard.press('Alt+a');
    if (!(await visible())) await this.page.keyboard.press('a');
  }
  await eventually(this, visible, (v) => v === (action === 'show'), () => ({
    message: `The addon panel did not ${action}.`,
    hint: 'The panel hides with its "Hide addon panel" button and comes back with the shortcut A (or from the settings menu).',
  }));
});

/**
 * Whether the addon panel shows.
 *
 * Example #1: Then the addon panel should be hidden
 * Example #2: And the addon panel should be shown
 * Example #3: Then the addon panel should be shown
 * Example #4: But the addon panel should be hidden
 * Example #5: And the addon panel should be hidden
 */
Then(/^the addon panel should be (hidden|shown)$/, async function (state) {
  await onWorkshop(this);
  const visible = async () => (await this.page.locator(PANEL).filter({ visible: true }).count()) > 0;
  await eventually(this, visible, (v) => v === (state === 'shown'), (v) => ({
    message: `Expected the addon panel to be ${state}, but it is ${v ? 'shown' : 'hidden'}.`,
    hint: 'A docs page shows no panel; the workshop remembers a hidden panel in the browser.',
  }));
});

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------

/**
 * Set a control of the open story: type in a text, number or colour field,
 * choose an option, slide a range, or turn a boolean on with "true". The
 * story renders again with the new arg.
 *
 * Example #1: When I set the control "label" to "Publish now"
 * Example #2: And I set the control "variant" to "danger"
 * Example #3: When we set the control "size" to "large"
 * Example #4: And I set the control "disabled" to "true"
 * Example #5: When I set the control "count" to "12"
 */
When(/^(I |we )*set the control "([^"]*)" to "([^"]*)"$/, async function (pronounCase, name, value) {
  await onWorkshop(this);
  await setControl(this, name, value);
  await settled(this);
});

/**
 * The value a control shows ("true" or "false" for a boolean).
 *
 * Example #1: Then the control "label" should be "Publish now"
 * Example #2: And the control "variant" should be "primary"
 * Example #3: Then the control "size" should be "medium"
 * Example #4: And the control "disabled" should be "true"
 * Example #5: Then the control "count" should be "3"
 */
Then(/^the control "([^"]*)" should be "([^"]*)"$/, async function (name, value) {
  await onWorkshop(this);
  await controlRow(this, name);
  await eventually(this, () => controlRows(this), (rows) => rows.some((r) => same(r.name, name) && same(r.value, value)), (rows) => {
    const r = rows.find((x) => same(x.name, name));
    return {
      message: `Expected the control "${name}" to be "${value}", but it is "${r ? (r.kind === 'unset' ? '(not set)' : r.value) : '(gone)'}".`,
      hint: 'A control shows the story\'s args: the story\'s own, those of the address, or those set in the panel.',
    };
  });
});

/**
 * The controls the panel lists for the open story, in their order; or one of
 * them is marked required.
 *
 * Example #1: Then the controls should be "label, variant, size, disabled, onClick"
 * Example #2: And the controls should be "label, count, backgroundColor, color"
 * Example #3: Then the controls should be "heading, onLogin"
 * Example #4: And the controls should be "tone, title, message, dismissible, onDismiss"
 * Example #5: Then the controls should be "label, variant, size, disabled, onClick"
 */
Then(/^the controls should be "([^"]*)"$/, async function (list) {
  await onWorkshop(this);
  await openPanel(this, 'Controls');
  const wanted = items(list);
  await eventually(this, () => controlRows(this), (rows) => rows.length === wanted.length && rows.every((r, i) => same(r.name, wanted[i])), (rows) => ({
    message: `Expected the controls ${listed(wanted)}, in that order. The panel lists ${listed(rows.map((r) => r.name))}.`,
    hint: 'The controls come from the component\'s props and the story\'s argTypes.',
  }));
});

/**
 * A control is marked required (a star after its name).
 *
 * Example #1: Then the control "label" should be required
 * Example #2: And the control "title" should be required
 * Example #3: Then the control "message" should be required
 * Example #4: And the control "label" should be required
 * Example #5: Then the control "title" should be required
 */
Then(/^the control "([^"]*)" should be required$/, async function (name) {
  await onWorkshop(this);
  const { row } = await controlRow(this, name);
  if (!row.required) throw friendly({ message: `The control "${name}" is not marked required.`, hint: 'A prop without "?" in its type is required.' });
});

/**
 * The options a select or radio control offers.
 *
 * Example #1: Then the control "variant" should offer "primary, secondary, danger"
 * Example #2: And the control "size" should offer "small, medium, large"
 * Example #3: Then the control "tone" should offer "info, success, warning, error"
 * Example #4: And the control "size" should offer "small, medium, large"
 * Example #5: Then the control "variant" should offer "primary, secondary, danger"
 */
Then(/^the control "([^"]*)" should offer "([^"]*)"$/, async function (name, list) {
  await onWorkshop(this);
  const { row } = await controlRow(this, name);
  const wanted = items(list);
  if (row.options.length !== wanted.length || !row.options.every((o, i) => same(o, wanted[i]))) {
    throw friendly({
      message: `Expected the control "${name}" to offer ${listed(wanted)}, but it offers ${row.options.length ? listed(row.options) : `nothing (it is a ${row.kind} control)`}.`,
      hint: 'The options come from the argTypes of the story (options and control type).',
    });
  }
});

/**
 * Reset the controls to the args of the story ("Reset controls").
 *
 * Example #1: When I reset the controls
 * Example #2: And I reset the controls
 * Example #3: When we reset the controls
 * Example #4: Then I reset the controls
 * Example #5: And we reset the controls
 */
When(/^(I |we )*reset the controls$/, async function (pronounCase) {
  await onWorkshop(this);
  await openPanel(this, 'Controls');
  await activePanel(this).getByRole('button', { name: 'Reset controls', exact: true }).click();
  await eventually(this, () => managerState(this), (s) => s && !s.args, (s) => ({
    message: `The address still carries args after "Reset controls": "${s ? s.args : ''}".`,
    hint: 'Reset controls puts back the args the story defines.',
  }));
  await settled(this);
});

/**
 * The address of the workshop carries an arg set by a control
 * ("args=label:Publish+now").
 *
 * Example #1: Then the address should keep the arg "label" as "Publish now"
 * Example #2: And the address should keep the arg "variant" as "danger"
 * Example #3: Then the address should keep the arg "disabled" as "!true"
 * Example #4: And the address should keep the arg "count" as "12"
 * Example #5: Then the address should keep the arg "size" as "large"
 */
Then(/^the address should keep the arg "([^"]*)" as "([^"]*)"$/, async function (name, value) {
  await eventually(this, () => managerState(this), (s) => s && s.args.split(';').some((pair) => {
    const at = pair.indexOf(':');
    return pair.slice(0, at) === name && clean(decodeURIComponent(pair.slice(at + 1).replace(/\+/g, ' '))) === clean(value);
  }), (s) => ({
    message: `Expected the address to keep the arg "${name}" as "${value}", but its args are "${s ? s.args || '(none)' : ''}".`,
    hint: 'A control writes the args it changes into the args= part of the address, so a link shares them.',
  }));
});

/**
 * The address of the workshop carries no args (the story's own args show).
 *
 * Example #1: Then the address should keep no args
 * Example #2: And the address should keep no args
 * Example #3: Then the address should keep no args
 * Example #4: But the address should keep no args
 * Example #5: And the address should keep no args
 */
Then(/^the address should keep no args$/, async function () {
  await eventually(this, () => managerState(this), (s) => s && !s.args, (s) => ({
    message: `Expected the address to keep no args, but it keeps "${s ? s.args : ''}".`,
    hint: 'A control changed from the story\'s own value writes it into the address.',
  }));
});

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

/** The names of the actions the Actions panel logged ("onClick"), newest last. */
async function loggedActions(world) {
  return activePanel(world).evaluate((el) => [...el.querySelectorAll('ol[role=tree] > li[role=treeitem]')]
    .map((li) => ((li.innerText || '').split('\n')[0] || '').replace(/^▶\s*/, '').split(':')[0].trim())
    .filter(Boolean)).catch(() => []);
}

/**
 * The Actions panel logged a call of a callback of the story, optionally a
 * number of times.
 *
 * Example #1: Then the actions should log "onClick"
 * Example #2: And the actions should log "onDismiss"
 * Example #3: Then the actions should log "onLogin"
 * Example #4: And the actions should log "onClick" 2 times
 * Example #5: Then the actions should log "onClick" 1 time
 */
Then(/^the actions should log "([^"]*)"(?: (\d+) times?)?$/, async function (name, times) {
  await onWorkshop(this);
  await openPanel(this, 'Actions');
  await eventually(this, () => loggedActions(this), (list) => {
    const n = list.filter((a) => a === name).length;
    return times === undefined || times === null ? n > 0 : n === Number(times);
  }, (list) => ({
    message: `Expected the actions to log "${name}"${times ? ` ${times} time(s)` : ''}. They log ${list.length ? listed(list.map((a) => `${a} (${list.filter((x) => x === a).length}×)`)) : 'nothing'}.`,
    hint: 'A callback arg made with fn() (or an action) logs each call; act in the canvas first.',
  }));
});

/**
 * The Actions panel logged nothing (since the story opened or the log was cleared).
 *
 * Example #1: Then the actions should log nothing
 * Example #2: And the actions should log nothing
 * Example #3: Then the actions should log nothing
 * Example #4: But the actions should log nothing
 * Example #5: And the actions should log nothing
 */
Then(/^the actions should log nothing$/, async function () {
  await onWorkshop(this);
  await openPanel(this, 'Actions');
  await eventually(this, () => loggedActions(this), (list) => list.length === 0, (list) => ({
    message: `Expected the actions to log nothing, but they log ${listed(list)}.`,
    hint: 'A play function calls the story\'s callbacks too; "Clear" empties the log.',
  }));
});

/**
 * Empty the actions log ("Clear").
 *
 * Example #1: When I clear the actions
 * Example #2: And I clear the actions
 * Example #3: When we clear the actions
 * Example #4: Then I clear the actions
 * Example #5: And we clear the actions
 */
When(/^(I |we )*clear the actions$/, async function (pronounCase) {
  await onWorkshop(this);
  const panel = await openPanel(this, 'Actions');
  await panel.getByRole('button', { name: 'Clear', exact: true }).click();
  await eventually(this, () => loggedActions(this), (list) => list.length === 0, (list) => ({
    message: `The actions log still holds ${listed(list)} after "Clear".`,
    hint: 'The Clear button sits at the foot of the Actions panel.',
  }));
});

// ---------------------------------------------------------------------------
// Interactions (the play function)
// ---------------------------------------------------------------------------

/** The status of the play function ("Pass", "Fail", "Runs") and its rows: name and status. */
async function interactions(world) {
  return activePanel(world).evaluate((el) => {
    const status = el.querySelector('[aria-label^="Story status:"]');
    const rows = [...el.querySelectorAll('button[aria-label]')].map((b) => b.getAttribute('aria-label'))
      .map((label) => label.match(/^(Go to interaction row|Interaction row): (.*)\. Status: (\w+)\.$/))
      .filter(Boolean)
      .map((m) => ({ top: m[1] === 'Go to interaction row', name: m[2], status: m[3] }));
    const text = el.innerText || '';
    return { status: status ? status.getAttribute('aria-label').replace(/^Story status:\s*/, '') : '', rows, text };
  }).catch(() => ({ status: '', rows: [], text: '' }));
}

/**
 * The play function of the story finished with a status: passed, or failed.
 *
 * Example #1: Then the interactions should pass
 * Example #2: And the interactions should pass
 * Example #3: Then the interactions should fail
 * Example #4: But the interactions should pass
 * Example #5: And the interactions should fail
 */
Then(/^the interactions should (pass|fail)$/, async function (outcome) {
  await onWorkshop(this);
  await openPanel(this, 'Interactions');
  await eventually(this, () => interactions(this), (s) => same(s.status, outcome === 'pass' ? 'Pass' : 'Fail'), (s) => ({
    message: `Expected the interactions to ${outcome}, but their status is "${s.status || (s.rows.length ? 'running' : 'none')}"${s.rows.length ? ` (${s.rows.map((r) => `${r.name}: ${r.status}`).join(', ')})` : ''}.`,
    hint: s.status ? 'A failing step of the play function shows its error in the panel.' : 'Only a story with a play function has interactions.',
  }));
});

/**
 * A step of the play function (a named step, or an interaction such as
 * "click" or "toHaveTextContent"), optionally with its status.
 *
 * Example #1: Then the interactions should list the step "Fill in the form"
 * Example #2: And the interactions should list the step "Sign in" as passed
 * Example #3: Then the interactions should list the step "Close the alert"
 * Example #4: And the interactions should list the step "toHaveTextContent" as passed
 * Example #5: Then the interactions should list the step "The alert is gone" as passed
 */
Then(/^the interactions should list the step "([^"]*)"(?: as (passed|failed))?$/, async function (name, status) {
  await onWorkshop(this);
  await openPanel(this, 'Interactions');
  await eventually(this, () => interactions(this), (s) => s.rows.some((r) => same(r.name, name) && (!status || same(r.status, status))), (s) => ({
    message: `Expected the interactions to list the step "${name}"${status ? ` as ${status}` : ''}. They list ${s.rows.length ? listed(s.rows.map((r) => `${r.name} (${r.status})`)) : 'nothing'}.`,
    hint: 'A step(\'…\') of the play function shows by its name; a call shows by its method (click, type, toHaveTextContent).',
  }));
});

/**
 * Run the play function of the story again ("Rerun").
 *
 * Example #1: When I rerun the interactions
 * Example #2: And I rerun the interactions
 * Example #3: When we rerun the interactions
 * Example #4: Then I rerun the interactions
 * Example #5: And we rerun the interactions
 */
When(/^(I |we )*rerun the interactions$/, async function (pronounCase) {
  await onWorkshop(this);
  const panel = await openPanel(this, 'Interactions');
  await panel.getByRole('button', { name: 'Rerun', exact: true }).click();
  await settled(this);
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

/** The counts of the accessibility checks (violations, passes, inconclusive) and the rules of the list shown. */
async function accessibility(world) {
  return activePanel(world).evaluate((el) => {
    const counts = {};
    for (const tab of el.querySelectorAll('[role=tab]')) {
      const lines = (tab.innerText || '').split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length === 2 && /^\d+$/.test(lines[1])) counts[lines[0].toLowerCase()] = Number(lines[1]);
    }
    const rules = [...el.querySelectorAll('button[aria-label^="Expand details for: "], button[aria-label^="Collapse details for: "]')]
      .map((b) => b.getAttribute('aria-label').replace(/^(Expand|Collapse) details for: /, ''));
    const selected = [...el.querySelectorAll('[role=tab][aria-selected=true]')].map((t) => (t.innerText || '').split('\n')[0].trim().toLowerCase());
    return { counts, rules, selected: selected[0] || '', text: el.innerText || '' };
  }).catch(() => ({ counts: {}, rules: [], selected: '', text: '' }));
}

/** Open the Accessibility panel and wait until its checks have run (the counts stay the same twice). */
async function checked(world) {
  await openPanel(world, 'Accessibility');
  let last = '';
  let same2 = 0;
  return eventually(world, () => accessibility(world), (s) => {
    const done = 'violations' in s.counts && 'passes' in s.counts && !/running|please wait/i.test(s.text);
    const key = JSON.stringify(s.counts);
    same2 = done && key === last ? same2 + 1 : 0;
    last = key;
    return same2 >= 2;
  }, (s) => ({
    message: `The accessibility checks did not finish: the panel shows "${clean(s.text).slice(0, 160)}".`,
    hint: 'The checks run in the canvas once the story has rendered; "Rerun accessibility scan" runs them again.',
  }));
}

/**
 * The number of violations, passes or inconclusive results of the
 * accessibility checks of the story.
 *
 * Example #1: Then the accessibility checks should find 0 violations
 * Example #2: And the accessibility checks should find 1 violation
 * Example #3: Then the accessibility checks should find 6 passes
 * Example #4: And the accessibility checks should find 1 inconclusive
 * Example #5: Then the accessibility checks should find 3 passes
 */
Then(/^the accessibility checks should find (\d+) (violations?|pass(?:es)?|inconclusive)$/, async function (count, kind) {
  await onWorkshop(this);
  const key = kind.startsWith('violation') ? 'violations' : (kind.startsWith('pass') ? 'passes' : 'inconclusive');
  const s = await checked(this);
  if (s.counts[key] !== Number(count)) {
    throw friendly({
      message: `Expected the accessibility checks to find ${count} ${key}, but they find ${s.counts[key]} (violations ${s.counts.violations}, passes ${s.counts.passes}, inconclusive ${s.counts.inconclusive}).`,
      hint: 'The checks read what the story renders now: its args and the background change the result.',
    });
  }
});

/**
 * A rule the accessibility checks report as a violation (or a pass, or an
 * inconclusive result), by its title ("Color contrast").
 *
 * Example #1: Then the accessibility checks should report the violation "Color contrast"
 * Example #2: And the accessibility checks should report the pass "Button name"
 * Example #3: Then the accessibility checks should report the violation "Color contrast"
 * Example #4: And the accessibility checks should report the inconclusive "Color contrast"
 * Example #5: Then the accessibility checks should report the pass "Nested interactive controls"
 */
Then(/^the accessibility checks should report the (violation|pass|inconclusive) "([^"]*)"$/, async function (kind, rule) {
  await onWorkshop(this);
  await checked(this);
  const tabName = kind === 'violation' ? 'Violations' : (kind === 'pass' ? 'Passes' : 'Inconclusive');
  await activePanel(this).getByRole('tab').filter({ hasText: new RegExp(`^\\s*${tabName}`) }).first().click();
  await eventually(this, () => accessibility(this), (s) => s.selected === tabName.toLowerCase() && s.rules.some((r) => same(r, rule)), (s) => ({
    message: `Expected the accessibility checks to report the ${kind} "${rule}". The ${tabName} list holds ${listed(s.rules)}.`,
    hint: 'A rule is named by its title as the panel shows it.',
  }));
});

module.exports = {};
