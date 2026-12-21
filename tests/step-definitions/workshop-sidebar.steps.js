'use strict';

// The workshop and its sidebar: opening the workshop, a story or a docs page
// (by its address or through the tree), the tree of groups, components and
// stories with its expanded and selected rows, and the search over it.

const { Given, When, Then } = require('@cucumber/cucumber');
const { gotoUrl, friendly } = require('webship-js/tests/step-definitions/webship');
const {
  SEARCH,
  clean,
  listed,
  same,
  items,
  siteUrl,
  eventually,
  findEntry,
  storiesOf,
  storyIndex,
  settled,
  onWorkshop,
  openEntry,
  openedEntry,
  entryName,
  managerState,
  sidebarRows,
  sidebarRow,
  nodeIds,
  fullTitle,
  setExpanded,
  reveal,
  searchResults,
} = require('./workshop-helpers');

/**
 * Open the home of the workshop (the address of cucumber.js) and wait until
 * its first entry has rendered in the canvas.
 *
 * Example #1: Given I open the component workshop
 * Example #2: When I open the component workshop
 * Example #3: Given we open the component workshop
 * Example #4: And I open the component workshop
 * Example #5: When we open the component workshop
 */
Given(/^(I |we )*open the component workshop$/, async function (pronounCase) {
  await gotoUrl(this.page, siteUrl(this, '/'));
  await settled(this);
  await eventually(this, () => sidebarRows(this), (rows) => rows.length > 0, () => ({
    message: `The workshop at ${this.page.url()} shows an empty sidebar.`,
    hint: 'The sidebar lists the stories of the index: check that the build found its stories.',
  }));
});

/**
 * Open a story of a component by its address (the story's id in the index),
 * and wait until it has rendered in the canvas. The component is named by its
 * title ("Components/Button") or the last part of it ("Button").
 *
 * Example #1: When I open the story "Primary" of "Components/Button"
 * Example #2: Given I open the story "Signed In" of "Login form"
 * Example #3: When we open the story "Low Contrast" of "Badge"
 * Example #4: And I open the story "Dismissed" of "Components/Alert"
 * Example #5: Given we open the story "Danger" of "Button"
 */
Given(/^(I |we )*open the story "([^"]*)" of "([^"]*)"$/, async function (pronounCase, name, title) {
  const entry = await findEntry(this, title, name, 'story');
  await openEntry(this, entry);
});

/**
 * Open the docs page of a component, or a docs page of its own
 * ("Introduction"), by its address.
 *
 * Example #1: When I open the docs page of "Components/Button"
 * Example #2: Given I open the docs page of "Introduction"
 * Example #3: When we open the docs page of "Login form"
 * Example #4: And I open the docs page of "Alert"
 * Example #5: Given we open the docs page of "Badge"
 */
Given(/^(I |we )*open the docs page of "([^"]*)"$/, async function (pronounCase, title) {
  const entry = await findEntry(this, title, null, 'docs');
  await openEntry(this, entry);
});

/**
 * Open a story with args set in its address (`name:value` pairs, separated by
 * ";"), the way a shared link carries them.
 *
 * Example #1: When I open the story "Primary" of "Button" with the args "label:Publish now"
 * Example #2: Given I open the story "Default" of "Badge" with the args "label:Inbox;count:7"
 * Example #3: When we open the story "Info" of "Alert" with the args "title:Read only"
 * Example #4: And I open the story "Primary" of "Components/Button" with the args "variant:danger"
 * Example #5: Given we open the story "Secondary" of "Button" with the args "size:small"
 */
Given(/^(I |we )*open the story "([^"]*)" of "([^"]*)" with the args "([^"]*)"$/, async function (pronounCase, name, title, args) {
  const entry = await findEntry(this, title, name, 'story');
  const encoded = args.split(';').map((pair) => pair.trim()).filter(Boolean).map((pair) => {
    const at = pair.indexOf(':');
    if (at < 1) throw friendly({ message: `"${pair}" is not an arg: write it as name:value.`, hint: 'Separate several args with ";" ("label:Inbox;count:7").' });
    return `${pair.slice(0, at)}:${encodeURIComponent(pair.slice(at + 1)).replace(/%20/g, '+')}`;
  }).join(';');
  await openEntry(this, entry, `&args=${encoded}`);
});

/**
 * Choose a story in the sidebar the way a person does: expand its groups and
 * its component, then click its row.
 *
 * Example #1: When I select the story "Secondary" of "Components/Button" in the sidebar
 * Example #2: And I select the story "Signed In" of "Login form" in the sidebar
 * Example #3: When we select the story "Empty" of "Badge" in the sidebar
 * Example #4: Then I select the story "Error" of "Alert" in the sidebar
 * Example #5: When I select the story "Danger" of "Button" in the sidebar
 */
When(/^(I |we )*select the story "([^"]*)" of "([^"]*)" in the sidebar$/, async function (pronounCase, name, title) {
  await onWorkshop(this);
  const entry = await findEntry(this, title, name, 'story');
  await reveal(this, entry.title);
  const row = sidebarRow(this, entry.id);
  await eventually(this, () => row.count(), (n) => n > 0, () => ({
    message: `The sidebar shows no row for ${entryName(entry)} after its groups were expanded.`,
    hint: 'A search hides the tree: clear the search first.',
  }));
  await row.first().click();
  await eventually(this, () => managerState(this), (s) => s && s.path === `/story/${entry.id}`, (s) => ({
    message: `Clicking ${entryName(entry)} in the sidebar opened "${s ? s.path : 'nothing'}".`,
    hint: 'A story row opens its story; a component row only expands.',
  }));
  await settled(this);
});

/**
 * Choose a docs page in the sidebar: the "Docs" row of a component, or a page
 * of its own ("Introduction").
 *
 * Example #1: When I select the docs page of "Components/Button" in the sidebar
 * Example #2: And I select the docs page of "Introduction" in the sidebar
 * Example #3: When we select the docs page of "Alert" in the sidebar
 * Example #4: Then I select the docs page of "Login form" in the sidebar
 * Example #5: When I select the docs page of "Badge" in the sidebar
 */
When(/^(I |we )*select the docs page of "([^"]*)" in the sidebar$/, async function (pronounCase, title) {
  await onWorkshop(this);
  const entry = await findEntry(this, title, null, 'docs');
  await reveal(this, entry.title);
  await sidebarRow(this, entry.id).first().click();
  await eventually(this, () => managerState(this), (s) => s && s.path === `/docs/${entry.id}`, (s) => ({
    message: `Clicking ${entryName(entry)} in the sidebar opened "${s ? s.path : 'nothing'}".`,
    hint: 'The docs row of a component is its first row once it is expanded.',
  }));
  await settled(this);
});

/**
 * The story (or docs page) open in the workshop: its address, its selected
 * row in the sidebar and its rendered canvas.
 *
 * Example #1: Then the story "Primary" of "Components/Button" should be open
 * Example #2: And the story "Signed In" of "Login form" should be open
 * Example #3: Then the docs page of "Button" should be open
 * Example #4: And the docs page of "Introduction" should be open
 * Example #5: Then the story "Default" of "Badge" should be open
 */
Then(/^the (?:story "([^"]*)"|docs page) of "([^"]*)" should be open$/, async function (name, title) {
  const entry = await findEntry(this, title, name || null, name ? 'story' : 'docs');
  await settled(this);
  const open = await openedEntry(this);
  if (!open || open.id !== entry.id) {
    throw friendly({
      message: `Expected ${entryName(entry)} to be open, but the workshop shows ${open && open.title ? entryName(open) : `"${open ? open.id : 'nothing'}"`}.`,
      hint: 'The address (?path=/story/<id>) names what is open.',
    });
  }
  await eventually(this, () => sidebarRows(this), (rows) => rows.some((row) => row.id === entry.id && row.selected), (rows) => ({
    message: `${entryName(entry)} is open, but its row is not selected in the sidebar (selected: ${listed(rows.filter((r) => r.selected).map((r) => r.label))}).`,
    hint: 'The sidebar marks the open entry with data-selected="true"; its group may be collapsed.',
  }));
});

/**
 * The sidebar lists a component, a group or a docs page at the top or under a
 * group.
 *
 * Example #1: Then the sidebar should list "Button" under "Components"
 * Example #2: And the sidebar should list "Login form" under "Forms"
 * Example #3: Then the sidebar should list "Introduction"
 * Example #4: And the sidebar should list "Components"
 * Example #5: Then the sidebar should list "Alert" under "Components"
 */
Then(/^the sidebar should list "([^"]*)"(?: under "([^"]*)")?$/, async function (label, group) {
  await onWorkshop(this);
  let prefix = '';
  if (group) {
    const groupTitle = await fullTitle(this, group);
    await reveal(this, groupTitle);
    prefix = nodeIds(groupTitle).pop();
  }
  await eventually(this, () => sidebarRows(this), (rows) => rows.some((row) => same(row.label, label) && (!prefix || (row.id.startsWith(`${prefix}-`) && row.id !== prefix))), (rows) => ({
    message: `Expected the sidebar to list "${label}"${group ? ` under "${group}"` : ''}. It lists ${listed(rows.filter((r) => !prefix || r.id.startsWith(`${prefix}-`)).map((r) => r.label))}${group ? ` under "${group}"` : ''}.`,
    hint: 'A row is named as the sidebar shows it; a collapsed group hides its rows.',
  }));
});

/**
 * The sidebar does not list a component or a page (at all, or under a group).
 *
 * Example #1: Then the sidebar should not list "Modal"
 * Example #2: And the sidebar should not list "Button" under "Forms"
 * Example #3: Then the sidebar should not list "Changelog"
 * Example #4: And the sidebar should not list "Login form" under "Components"
 * Example #5: Then the sidebar should not list "Tooltip" under "Components"
 */
Then(/^the sidebar should not list "([^"]*)"(?: under "([^"]*)")?$/, async function (label, group) {
  await onWorkshop(this);
  let prefix = '';
  if (group) {
    const groupTitle = await fullTitle(this, group);
    await reveal(this, groupTitle);
    prefix = nodeIds(groupTitle).pop();
  }
  const rows = await sidebarRows(this);
  const found = rows.find((row) => same(row.label, label) && (!prefix || row.id.startsWith(`${prefix}-`)));
  if (found) {
    throw friendly({
      message: `Expected the sidebar not to list "${label}"${group ? ` under "${group}"` : ''}, but it does (${found.kind} "${found.id}").`,
      hint: 'Every entry of the story index has its row in the sidebar.',
    });
  }
});

/**
 * The stories (and the docs page) a component lists in the sidebar, in their
 * order. The component is expanded first.
 *
 * Example #1: Then the sidebar should list the entries "Docs, Primary, Secondary, Danger, Disabled" of "Components/Button"
 * Example #2: And the sidebar should list the entries "Docs, Empty, Signed In, Missing Password" of "Login form"
 * Example #3: Then the sidebar should list the entries "Docs, Default, Empty, Low Contrast" of "Badge"
 * Example #4: And the sidebar should list the entries "Docs, Info, Success, Error, Dismissed" of "Alert"
 * Example #5: Then the sidebar should list the entries "Docs, Primary, Secondary, Danger, Disabled" of "Button"
 */
Then(/^the sidebar should list the entries "([^"]*)" of "([^"]*)"$/, async function (list, title) {
  await onWorkshop(this);
  const whole = await fullTitle(this, title);
  await reveal(this, whole);
  const id = nodeIds(whole).pop();
  const wanted = items(list);
  await eventually(this, () => sidebarRows(this), (rows) => {
    const got = rows.filter((row) => row.id.startsWith(`${id}--`)).map((row) => row.label);
    return got.length === wanted.length && got.every((label, i) => same(label, wanted[i]));
  }, (rows) => ({
    message: `Expected "${whole}" to list ${listed(wanted)} in the sidebar, in that order. It lists ${listed(rows.filter((row) => row.id.startsWith(`${id}--`)).map((row) => row.label))}.`,
    hint: 'The stories show in the order of the story file\'s exports, after the docs page.',
  }));
});

/**
 * Expand or collapse a group or a component of the sidebar.
 *
 * Example #1: When I expand "Components/Alert" in the sidebar
 * Example #2: And I collapse "Components/Button" in the sidebar
 * Example #3: When we expand "Login form" in the sidebar
 * Example #4: And I collapse "Forms" in the sidebar
 * Example #5: When I expand "Badge" in the sidebar
 */
When(/^(I |we )*(expand|collapse) "([^"]*)" in the sidebar$/, async function (pronounCase, action, title) {
  await onWorkshop(this);
  const whole = await fullTitle(this, title);
  const ids = nodeIds(whole);
  if (action === 'expand') await reveal(this, whole);
  else {
    await reveal(this, ids.length > 1 ? whole.split('/').slice(0, -1).join('/') : whole);
    await setExpanded(this, ids[ids.length - 1], false);
  }
});

/**
 * Whether a group or a component of the sidebar is expanded.
 *
 * Example #1: Then "Components/Alert" should be expanded in the sidebar
 * Example #2: And "Components/Button" should be collapsed in the sidebar
 * Example #3: Then "Forms" should be expanded in the sidebar
 * Example #4: And "Login form" should be collapsed in the sidebar
 * Example #5: Then "Badge" should be collapsed in the sidebar
 */
Then(/^"([^"]*)" should be (expanded|collapsed) in the sidebar$/, async function (title, state) {
  await onWorkshop(this);
  const whole = await fullTitle(this, title);
  const id = nodeIds(whole).pop();
  await eventually(this, () => sidebarRows(this), (rows) => rows.some((row) => row.id === id && row.expanded === (state === 'expanded' ? 'true' : 'false')), (rows) => {
    const row = rows.find((r) => r.id === id);
    return {
      message: row
        ? `Expected "${whole}" to be ${state} in the sidebar, but it is ${row.expanded === 'true' ? 'expanded' : 'collapsed'}.`
        : `The sidebar shows no row for "${whole}".`,
      hint: row ? 'The workshop expands the component of the open story by itself.' : 'Its group may be collapsed, or a search hides the tree.',
    };
  });
});

/**
 * How many stories a component has (its docs page aside), read in the index.
 *
 * Example #1: Then "Components/Button" should have 4 stories
 * Example #2: And "Login form" should have 3 stories
 * Example #3: Then "Badge" should have 3 stories
 * Example #4: And "Alert" should have 4 stories
 * Example #5: Then "Components/Alert" should have 4 stories
 */
Then(/^"([^"]*)" should have (\d+) stor(?:y|ies)$/, async function (title, count) {
  await findEntry(this, title, null, 'docs').catch(() => null);
  const stories = await storiesOf(this, title);
  if (!stories.length) {
    const index = await storyIndex(this);
    throw friendly({ message: `The workshop has no component "${title}". It has ${listed([...new Set(index.map((e) => e.title))])}.`, hint: 'Name it by its title in the sidebar.' });
  }
  if (stories.length !== Number(count)) {
    throw friendly({
      message: `Expected "${stories[0].title}" to have ${count} stories, but it has ${stories.length}: ${listed(stories.map((s) => s.name))}.`,
      hint: 'Each named export of a story file is a story.',
    });
  }
});

/**
 * Type in the search box of the sidebar ("Find components").
 *
 * Example #1: When I search the sidebar for "badge"
 * Example #2: And I search the sidebar for "login"
 * Example #3: When we search the sidebar for "primary"
 * Example #4: And I search the sidebar for "nothing like this"
 * Example #5: When I search the sidebar for "alert"
 */
When(/^(I |we )*search the sidebar for "([^"]*)"$/, async function (pronounCase, text) {
  await onWorkshop(this);
  const box = this.page.locator(SEARCH);
  if (!(await box.count())) throw friendly({ message: 'The sidebar has no search box.', hint: 'The search box shows over the tree; a narrow window hides the sidebar behind its menu.' });
  await box.fill(text);
  await eventually(this, () => searchResults(this), (r) => !text || r.results.length > 0 || r.empty, () => ({
    message: `The search for "${text}" showed no results and no "No components found".`,
    hint: 'The search answers while one types.',
  }));
});

/**
 * Clear the search box of the sidebar, which shows the tree again.
 *
 * Example #1: When I clear the sidebar search
 * Example #2: And I clear the sidebar search
 * Example #3: When we clear the sidebar search
 * Example #4: Then I clear the sidebar search
 * Example #5: And we clear the sidebar search
 */
When(/^(I |we )*clear the sidebar search$/, async function (pronounCase) {
  await onWorkshop(this);
  const box = this.page.locator(SEARCH);
  await box.fill('');
  // An empty search box that keeps the focus lists the recently opened entries: Escape closes that list.
  await box.press('Escape');
  await eventually(this, async () => {
    const r = await searchResults(this);
    // A press that fails here is read as "not yet" by the wait.
    if (r.results.length || r.empty) await box.press('Escape');
    return r;
  }, (r) => r.results.length === 0 && !r.empty, (r) => ({
    message: `The sidebar still shows ${r.empty ? '"No components found"' : `the results ${listed(r.results.map((x) => x.label))}`} after its search box was cleared.`,
    hint: 'An empty search box shows the tree.',
  }));
});

/**
 * A result of the sidebar's search, by its label, and optionally its path.
 *
 * Example #1: Then the sidebar search should find "Badge"
 * Example #2: And the sidebar search should find "Login form" in "Forms"
 * Example #3: Then the sidebar search should find "Primary" in "Components / Button"
 * Example #4: And the sidebar search should find "Alert" in "Components"
 * Example #5: Then the sidebar search should find "Signed In"
 */
Then(/^the sidebar search should find "([^"]*)"(?: in "([^"]*)")?$/, async function (label, path) {
  await eventually(this, () => searchResults(this), (r) => r.results.some((x) => same(x.label, label) && (!path || same(x.path.replace(/\s*\/\s*/g, '/'), path.replace(/\s*\/\s*/g, '/')))), (r) => ({
    message: `Expected the sidebar search to find "${label}"${path ? ` in "${path}"` : ''}. It found ${r.empty ? 'nothing ("No components found")' : listed(r.results.map((x) => `${x.label}${x.path ? ` in ${x.path}` : ''}`))}.`,
    hint: 'Search the sidebar first; the search matches names and paths loosely.',
  }));
});

/**
 * The sidebar's search found nothing ("No components found").
 *
 * Example #1: Then the sidebar search should find nothing
 * Example #2: And the sidebar search should find nothing
 * Example #3: Then the sidebar search should find nothing
 * Example #4: But the sidebar search should find nothing
 * Example #5: And the sidebar search should find nothing
 */
Then(/^the sidebar search should find nothing$/, async function () {
  await eventually(this, () => searchResults(this), (r) => r.empty && r.results.length === 0, (r) => ({
    message: `Expected the sidebar search to find nothing, but it found ${listed(r.results.map((x) => x.label))}.`,
    hint: 'The search matches loosely: a few letters of a name are enough for a result.',
  }));
});

/**
 * Open a result of the sidebar's search by its label.
 *
 * Example #1: When I open the search result "Badge"
 * Example #2: And I open the search result "Login form"
 * Example #3: When we open the search result "Primary"
 * Example #4: And I open the search result "Alert"
 * Example #5: When I open the search result "Signed In"
 */
When(/^(I |we )*open the search result "([^"]*)"$/, async function (pronounCase, label) {
  const results = await eventually(this, () => searchResults(this), (r) => r.results.some((x) => same(x.label, label)), (r) => ({
    message: `The sidebar search shows no result "${label}". It shows ${listed(r.results.map((x) => x.label))}.`,
    hint: 'Search the sidebar first.',
  }));
  const at = results.results.findIndex((x) => same(x.label, label));
  const before = (await managerState(this) || {}).path;
  await this.page.locator('#storybook-explorer-menu [role=listbox] [role=option]').nth(at).click();
  await eventually(this, () => managerState(this), (s) => s && s.path && s.path !== before, () => ({
    message: `Opening the search result "${label}" did not change what the workshop shows.`,
    hint: 'A component result opens its first story or its docs page.',
  }));
  await settled(this);
});

/**
 * The title of the browser tab: the open story's title and name.
 *
 * Example #1: Then the workshop title should be "Components / Button - Primary"
 * Example #2: And the workshop title should be "Forms / Login form - Signed In"
 * Example #3: Then the workshop title should be "Introduction - Introduction"
 * Example #4: And the workshop title should be "Components / Button - Docs"
 * Example #5: Then the workshop title should be "Components / Badge - Default"
 */
Then(/^the workshop title should be "([^"]*)"$/, async function (title) {
  await onWorkshop(this);
  await eventually(this, () => managerState(this), (s) => s && clean(s.title.replace(/\s*⋅.*$/, '')) === clean(title), (s) => ({
    message: `Expected the title "${title}", but the browser tab reads "${s ? s.title : ''}".`,
    hint: 'The title is the component\'s title, a dash and the story\'s name, then the name of the workshop.',
  }));
});

module.exports = {};
