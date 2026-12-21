'use strict';

// Shared helpers for the step files of this pack.
//
// Not a step file: it registers no step definitions and no hooks. It holds the
// plumbing the steps use and that a project can require for its own steps:
// the wait budget, the story index, the workshop's own loading signals, and
// the parts of the page every workshop has (the sidebar with its tree and its
// search, the canvas frame, the addon panel with its tabs, the toolbar).
//
// The workshop is two pages in one: the manager (the sidebar, the toolbar and
// the addon panel) and the preview, a frame (`#storybook-preview-iframe`) that
// renders one story (`#storybook-root`) or one docs page (`#storybook-docs`).
// A page load is only the start: the preview shows its own loaders
// (`.sb-preparing-story`, `.sb-preparing-docs`) until the story has rendered,
// and marks its body `sb-show-main` (rendered) or `sb-show-errordisplay` (the
// story failed or does not exist). Every wait reads those, never a fixed
// sleep or the network going quiet.
//
// Everything builds on webship-js's own helpers (`gotoUrl`, `friendly`) so the
// steps fail the way the core webship-js steps do.

const webship = require('webship-js/tests/step-definitions/webship');

const { gotoUrl, friendly, waitBudget } = webship;

const PREVIEW = '#storybook-preview-iframe';
const PANEL = '#storybook-panel-root';
const SEARCH = '#storybook-explorer-searchfield';
const NOT_THE_WORKSHOP = 'Open the workshop first (I open the component workshop), and check launchUrl in cucumber.js.';

/**
 * The per-assertion wait budget: `minWaitTime.page` from cucumber.js, at least
 * webship-js's `waitBudget(world, 'step')` (`WEBSHIP_WAIT_STEP`, then
 * `worldParameters.timeouts.step`, 10 seconds by default). Kept below
 * webship-js's 45 second step timeout.
 *
 * @param {object} world
 * @returns {number}
 */
function budget(world) {
  return Math.max((world && world.minWaitTime && world.minWaitTime.page) || 0, waitBudget(world, 'step'));
}

/** White space collapsed and trimmed. */
function clean(text) {
  return String(text === null || text === undefined ? '' : text).replace(/\s+/g, ' ').trim();
}

/** A list for an error message: `"a", "b", "c"` or `(none)`. */
function listed(values) {
  const items = [...new Set((values || []).map(clean).filter(Boolean))];
  return items.length ? items.map((item) => `"${item}"`).join(', ') : '(none)';
}

/** The same text, letter case and white space aside. */
function same(a, b) {
  return clean(a).toLowerCase() === clean(b).toLowerCase();
}

/** Whether `text` holds `part`, letter case and white space aside. */
function holds(text, part) {
  return clean(text).toLowerCase().includes(clean(part).toLowerCase());
}

/** A comma-separated list of a step ("Primary, Secondary, Danger") as its items. */
function items(text) {
  return String(text || '').split(',').map(clean).filter(Boolean);
}

/** The site root without a trailing slash. */
function siteRoot(world) {
  return String(world.launchUrl || (world.parameters && world.parameters.launchUrl) || '').replace(/\/+$/, '');
}

/** Join the site root and a path with exactly one slash. Absolute URLs pass through. */
function siteUrl(world, url) {
  if (!url) return siteRoot(world) + '/';
  if (/^https?:\/\//i.test(url)) return url;
  return siteRoot(world) + '/' + String(url).replace(/^\/+/, '');
}

/** Whether the browser shows a page of the site under test. */
function onSite(world) {
  try {
    return new URL(world.page.url()).origin === new URL(siteUrl(world, '/')).origin;
  } catch {
    return false;
  }
}

/**
 * Read `read` until `check` accepts its value, at most `timeout` ms (the
 * budget by default), with webship-js's `eventually`; then throw the friendly
 * error `explain` builds from the last value read, in the step's own words.
 * (webship-js's `eventually` reads an error of `read` as "not yet", so what it
 * throws is the wait running out.) A read must not wait for an element: it
 * runs inside the wait.
 */
async function eventually(world, read, check, explain, timeout) {
  let value;
  try {
    return await webship.eventually(world, async () => { value = await read(); return value; }, check, { timeout: timeout || budget(world) });
  } catch (error) {
    throw friendly(explain(value));
  }
}

/**
 * The id the workshop gives a title or a name: lower case, every run of other
 * characters a dash ("Components/Login form" → "components-login-form").
 */
function sanitize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ---------------------------------------------------------------------------
// The story index (index.json, served by the development server and written
// by the static build)
// ---------------------------------------------------------------------------

/**
 * The entries of the story index: `{ id, title, name, type, tags, importPath }`
 * each, in the order of the index. Read once per scenario.
 */
async function storyIndex(world, fresh) {
  if (world.__workshopIndex && !fresh) return world.__workshopIndex;
  const url = siteUrl(world, '/index.json');
  let response;
  try {
    response = await world.page.request.get(url, { failOnStatusCode: false });
  } catch (error) {
    throw friendly({ message: `Could not read the story index ${url}.`, cause: error, hint: 'Check that the workshop is up and that launchUrl in cucumber.js points at it.' });
  }
  let body = null;
  if (response.ok()) body = await response.json().catch(() => null);
  if (!body || typeof body.entries !== 'object') {
    throw friendly({
      message: `The story index ${url} answered ${response.status()} without entries.`,
      hint: 'A workshop serves index.json at its root (the development server makes it, a static build writes it). Check launchUrl in cucumber.js.',
    });
  }
  world.__workshopIndex = Object.values(body.entries).map((entry) => ({
    id: entry.id,
    title: entry.title,
    name: entry.name,
    type: entry.type,
    tags: entry.tags || [],
    importPath: entry.importPath || '',
  }));
  return world.__workshopIndex;
}

/** Whether a component title ("Components/Button") names this entry's: the whole title or its last part. */
function titleMatches(entry, title) {
  if (same(entry.title, title)) return true;
  const parts = String(entry.title).split('/');
  return same(parts[parts.length - 1], title);
}

/** The titles of the index, each once. */
function titles(index) {
  return [...new Set(index.map((entry) => entry.title))];
}

/**
 * The entry of a story ("Primary" of "Components/Button") or of a docs page
 * (type "docs": the page of a component, or a page of its own such as
 * "Introduction"). Throws with what the index holds.
 */
async function findEntry(world, title, name, type) {
  const index = await storyIndex(world);
  const ofTitle = index.filter((entry) => titleMatches(entry, title));
  if (!ofTitle.length) {
    throw friendly({
      message: `The workshop has no component or page "${title}". It has ${listed(titles(index))}.`,
      hint: 'Name a component by its title in the sidebar ("Components/Button"), or by its last part ("Button") when only one has it.',
    });
  }
  const fullTitles = [...new Set(ofTitle.map((entry) => entry.title))];
  if (fullTitles.length > 1) {
    throw friendly({
      message: `"${title}" names more than one component: ${listed(fullTitles)}.`,
      hint: 'Name it by its whole title, with its groups ("Components/Button").',
    });
  }
  const wanted = type || 'story';
  const found = ofTitle.find((entry) => entry.type === wanted && (wanted === 'docs' ? (!name || same(entry.name, name)) : same(entry.name, name)));
  if (found) return found;
  const kinds = ofTitle.filter((entry) => entry.type === wanted).map((entry) => entry.name);
  throw friendly({
    message: wanted === 'docs'
      ? `"${fullTitles[0]}" has no docs page. It has the stories ${listed(ofTitle.filter((e) => e.type === 'story').map((e) => e.name))}.`
      : `"${fullTitles[0]}" has no story "${name}". It has ${listed(kinds)}.`,
    hint: wanted === 'docs'
      ? 'A component gets a docs page from the "autodocs" tag or from a docs file of its own.'
      : 'A story is named as the sidebar shows it ("Signed In" for the export SignedIn).',
  });
}

/** The stories of a component, in the order of the index. */
async function storiesOf(world, title) {
  const index = await storyIndex(world);
  return index.filter((entry) => entry.type === 'story' && titleMatches(entry, title));
}

// ---------------------------------------------------------------------------
// The manager and the preview in the page
// ---------------------------------------------------------------------------

/** Whether the browser shows a story in isolation (iframe.html), without the manager. */
function isolated(world) {
  try {
    return /\/iframe\.html$/.test(new URL(world.page.url()).pathname);
  } catch {
    return false;
  }
}

/** The frame of the preview: the frame of the canvas in the manager, the page itself in isolation. */
async function previewFrame(world) {
  if (isolated(world)) return world.page.mainFrame();
  const handle = await world.page.$(PREVIEW).catch(() => null);
  return handle ? handle.contentFrame() : null;
}

/**
 * What the preview shows: `main` (a story or a docs page rendered), `error`
 * (the error display), `loading`; whether a loader shows, and the text of the
 * story root, of the docs root and of the error display.
 */
async function previewState(world) {
  const frame = await previewFrame(world).catch(() => null);
  if (!frame) return null;
  return frame.evaluate(() => {
    const visible = (el) => !!el && !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    const body = document.body;
    if (!body) return null;
    const cls = body.className || '';
    const root = document.querySelector('#storybook-root');
    const docs = document.querySelector('#storybook-docs');
    const errorBox = document.querySelector('.sb-errordisplay');
    return {
      mode: cls.includes('sb-show-errordisplay') ? 'error' : (cls.includes('sb-show-main') ? 'main' : (cls.includes('sb-show-nopreview') ? 'none' : 'loading')),
      preparing: visible(document.querySelector('.sb-preparing-story')) || visible(document.querySelector('.sb-preparing-docs')),
      story: !!root && visible(root) && root.children.length > 0,
      docs: !!docs && visible(docs) && docs.children.length > 0,
      storyText: root && visible(root) ? root.innerText : '',
      docsText: docs && visible(docs) ? docs.innerText : '',
      error: cls.includes('sb-show-errordisplay') ? (errorBox ? errorBox.innerText : body.innerText) : '',
      configType: window.CONFIG_TYPE || '',
    };
  }).catch(() => null);
}

/** What the manager shows: whether it is there, its kind of build, the open path and the rows of the sidebar. */
async function managerState(world) {
  return world.page.evaluate(() => {
    const params = new URLSearchParams(location.search);
    return {
      manager: !!document.querySelector('#storybook-preview-iframe'),
      tree: document.querySelectorAll('[data-item-id][data-ref-id="storybook_internal"]').length,
      configType: window.CONFIG_TYPE || '',
      path: params.get('path') || '',
      args: params.get('args') || '',
      globals: params.get('globals') || '',
      title: document.title,
    };
  }).catch(() => null);
}

/**
 * Wait until the workshop has settled: the manager is there (unless a story
 * is open in isolation) and the preview shows a rendered story or docs page
 * with no loader, or its error display, twice in a row.
 */
async function settled(world, timeout) {
  let quiet = 0;
  const read = async () => ({ manager: isolated(world) ? { manager: true, tree: 1 } : await managerState(world), preview: await previewState(world) });
  return eventually(world, read, (s) => {
    const ok = s.manager && s.manager.manager && s.preview && !s.preview.preparing
      && ((s.preview.mode === 'main' && (s.preview.story || s.preview.docs)) || s.preview.mode === 'error' || (s.preview.mode === 'none' && s.manager.tree > 0));
    quiet = ok ? quiet + 1 : 0;
    return quiet >= 2;
  }, (s) => ({
    message: !s.manager || !s.manager.manager
      ? `The page ${world.page.url()} shows no workshop: no canvas frame (${PREVIEW}).`
      : `The story in ${world.page.url()} did not finish rendering: the canvas ${!s.preview ? 'has no document yet' : (s.preview.preparing ? 'still shows its loader' : `is "${s.preview.mode}" with nothing rendered`)}.`,
    hint: !s.manager || !s.manager.manager
      ? NOT_THE_WORKSHOP
      : 'A story renders in the canvas frame: check the browser console for an error of the component, and that the build is complete.',
  }), timeout);
}

/** Open the workshop when the browser is not on a page of it, and wait for it. */
async function onWorkshop(world) {
  if (!onSite(world)) {
    await gotoUrl(world.page, siteUrl(world, '/'));
  }
  return settled(world);
}

/** Open an entry of the index (a story or a docs page) by its address, and wait until it has rendered. */
async function openEntry(world, entry, extra) {
  const mode = entry.type === 'docs' ? 'docs' : 'story';
  await gotoUrl(world.page, siteUrl(world, `/?path=/${mode}/${entry.id}${extra || ''}`));
  await eventually(world, () => managerState(world), (s) => s && s.path === `/${mode}/${entry.id}`, (s) => ({
    message: `Expected the workshop to open "/${mode}/${entry.id}", but it shows "${s ? s.path : 'no workshop'}".`,
    hint: NOT_THE_WORKSHOP,
  }));
  return settled(world);
}

/** The entry open in the manager (from its path), or null. */
async function openedEntry(world) {
  let id = '';
  if (isolated(world)) {
    id = new URL(world.page.url()).searchParams.get('id') || '';
  } else {
    const state = await managerState(world);
    id = state && state.path ? state.path.replace(/^\/(story|docs)\//, '') : '';
  }
  if (!id) return null;
  const index = await storyIndex(world);
  return index.find((entry) => entry.id === id) || { id, title: '', name: '', type: '' };
}

/** "Primary" of "Components/Button": how a message names an entry. */
function entryName(entry) {
  if (!entry) return 'nothing';
  return entry.type === 'docs' ? `the docs page "${entry.title}"` : `the story "${entry.name}" of "${entry.title}"`;
}

// ---------------------------------------------------------------------------
// The canvas
// ---------------------------------------------------------------------------

/** The root a story renders into, in the canvas frame (or the page, in isolation). */
function canvas(world) {
  if (isolated(world)) return world.page.locator('#storybook-root');
  return world.page.frameLocator(PREVIEW).locator('#storybook-root');
}

/** The root of the docs page, in the canvas frame. */
function docsRoot(world) {
  return world.page.frameLocator(PREVIEW).locator('#storybook-docs');
}

/** The visible text of the story, or of the docs page when one is open. */
async function canvasText(world) {
  const state = await previewState(world);
  if (!state) return '';
  return state.story ? state.storyText : state.docsText;
}

/**
 * An element of the canvas with a role and an accessible name ("Sign in"
 * button), the first visible one. Throws with what the canvas holds of that role.
 */
async function canvasElement(world, role, name) {
  const root = canvas(world);
  const element = root.getByRole(role, { name, exact: true });
  try {
    await element.first().waitFor({ state: 'visible', timeout: budget(world) });
  } catch {
    const names = await root.getByRole(role).evaluateAll((els) => els.map((el) => el.getAttribute('aria-label') || el.innerText || el.value || '')).catch(() => []);
    throw friendly({
      message: `The canvas shows no ${role} "${name}". It shows the ${role}s ${listed(names)}.`,
      hint: 'The canvas holds the story that is open: open the story first, and name the element as a person reads it.',
    });
  }
  return element.first();
}

/** A field of the canvas by its label ("User name"). */
async function canvasField(world, label) {
  const root = canvas(world);
  const field = root.getByLabel(label, { exact: true });
  try {
    await field.first().waitFor({ state: 'visible', timeout: budget(world) });
  } catch {
    const labels = await root.locator('label').evaluateAll((els) => els.map((el) => el.innerText)).catch(() => []);
    throw friendly({
      message: `The canvas has no field labelled "${label}". It has the labels ${listed(labels)}.`,
      hint: 'Name the field by its visible label.',
    });
  }
  return field.first();
}

// ---------------------------------------------------------------------------
// The sidebar
// ---------------------------------------------------------------------------

/** The rows of the sidebar's tree: id, kind (root, group, component, document, story), label, expanded, selected. */
async function sidebarRows(world) {
  return world.page.evaluate(() => [...document.querySelectorAll('[data-item-id][data-ref-id="storybook_internal"]')].map((row) => ({
    id: row.getAttribute('data-item-id'),
    kind: row.getAttribute('data-nodetype') || '',
    label: (row.innerText || '').split('\n')[0].trim(),
    // The row carries its state, or (on the 10.x manager) the toggle inside it does.
    expanded: row.getAttribute('aria-expanded') !== null ? row.getAttribute('aria-expanded') : ((row.querySelector('[aria-expanded]') || { getAttribute: () => null }).getAttribute('aria-expanded')),
    selected: row.getAttribute('data-selected') === 'true',
  }))).catch(() => []);
}

/** The row of the sidebar with an id. */
function sidebarRow(world, id) {
  return world.page.locator(`[data-item-id="${id}"][data-ref-id="storybook_internal"]`);
}

/**
 * The ids of the nodes of a title path ("Components/Button" → "components",
 * "components-button"): each a row of the tree, from the top.
 */
function nodeIds(title) {
  const parts = String(title).split('/');
  return parts.map((part, i) => sanitize(parts.slice(0, i + 1).join('/')));
}

/** The whole title of a component named by its title or its last part. */
async function fullTitle(world, title) {
  const index = await storyIndex(world);
  const found = [...new Set(index.filter((entry) => titleMatches(entry, title)).map((entry) => entry.title))];
  if (found.length === 1) return found[0];
  const groups = [...new Set(index.flatMap((entry) => {
    const parts = entry.title.split('/');
    return parts.slice(0, -1).map((part, i) => parts.slice(0, i + 1).join('/'));
  }))];
  const group = groups.find((g) => same(g, title));
  if (group) return group;
  throw friendly({
    message: found.length
      ? `"${title}" names more than one component: ${listed(found)}.`
      : `The workshop has no component or group "${title}". It has ${listed(titles(index))}.`,
    hint: 'Name it as the sidebar shows it, with its groups ("Components/Button").',
  });
}

/** Expand (or collapse) a node of the sidebar, and wait until it shows so. */
async function setExpanded(world, id, expanded) {
  const row = sidebarRow(world, id);
  await eventually(world, () => row.count(), (n) => n > 0, () => ({
    message: `The sidebar shows no row "${id}".`,
    hint: 'A row shows once the group above it is expanded; a search hides the tree.',
  }));
  const state = () => row.first().evaluate((el) => (el.getAttribute('aria-expanded') !== null ? el.getAttribute('aria-expanded') : ((el.querySelector('[aria-expanded]') || { getAttribute: () => null }).getAttribute('aria-expanded'))));
  const now = await state();
  if (now === null) {
    throw friendly({ message: `The row "${id}" of the sidebar is a story or a page: it does not expand.`, hint: 'Expand a group or a component.' });
  }
  if ((now === 'true') !== expanded) {
    const toggle = row.first().getByRole('button', { name: expanded ? 'Expand' : 'Collapse', exact: true });
    if (await toggle.count()) await toggle.first().click();
    else await row.first().click();
  }
  await eventually(world, state, (v) => (v === 'true') === expanded, (v) => ({
    message: `Expected the row "${id}" of the sidebar to be ${expanded ? 'expanded' : 'collapsed'}, but it is ${v === 'true' ? 'expanded' : 'collapsed'}.`,
    hint: 'The arrow of a group or a component toggles it.',
  }));
}

/** Expand every node above an id, so its row shows. */
async function reveal(world, title) {
  const ids = nodeIds(title);
  for (const id of ids) {
    const row = sidebarRow(world, id);
    if (!(await row.count())) continue;
    const expanded = await row.first().evaluate((el) => (el.getAttribute('aria-expanded') !== null ? el.getAttribute('aria-expanded') : ((el.querySelector('[aria-expanded]') || { getAttribute: () => null }).getAttribute('aria-expanded'))));
    if (expanded === 'false') await setExpanded(world, id, true);
  }
}

/** The results of the sidebar's search: the label and the path of each. */
async function searchResults(world) {
  return world.page.evaluate(() => {
    const menu = document.querySelector('#storybook-explorer-menu');
    if (!menu) return { results: [], empty: false };
    const results = [...menu.querySelectorAll('[role=listbox] [role=option]')].map((option) => {
      const lines = (option.innerText || '').split('\n').map((line) => line.trim()).filter(Boolean);
      return { label: lines[0] || '', path: lines.slice(1).join(' / ') };
    });
    return { results, empty: /No components found/.test(menu.innerText || '') };
  }).catch(() => ({ results: [], empty: false }));
}

// ---------------------------------------------------------------------------
// The addon panel
// ---------------------------------------------------------------------------

/** The tabs of the addon panel: name (without its count), count, selected. */
async function panelTabs(world) {
  return world.page.evaluate(() => {
    const root = document.querySelector('#storybook-panel-root');
    if (!root) return null;
    const list = root.querySelector('[role=tablist]');
    if (!list) return [];
    return [...list.querySelectorAll('[role=tab]')].map((tab) => {
      const lines = (tab.innerText || '').split('\n').map((line) => line.trim()).filter(Boolean);
      const count = lines.length > 1 && /^\d+$/.test(lines[lines.length - 1]) ? Number(lines.pop()) : null;
      return { name: lines.join(' '), count, selected: tab.getAttribute('aria-selected') === 'true' };
    });
  }).catch(() => null);
}

/** The tab of the addon panel with a name ("Controls"). Throws with the tabs there are. */
async function panelTab(world, name) {
  const tabs = await eventually(world, () => panelTabs(world), (list) => Array.isArray(list) && list.length > 0, (list) => ({
    message: list === null ? 'The workshop shows no addon panel.' : 'The addon panel has no tabs.',
    hint: 'The panel shows under (or beside) the canvas of a story, not on a docs page; "I show the addon panel" brings back a hidden one.',
  }));
  const tab = tabs.find((t) => same(t.name, name));
  if (!tab) {
    throw friendly({
      message: `The addon panel has no tab "${name}". It has ${listed(tabs.map((t) => t.name))}.`,
      hint: 'Each addon of the workshop adds its tab; an addon that is not installed has none.',
    });
  }
  return tab;
}

/** The panel of the selected tab (the hidden panels of the other tabs stay in the page). */
function activePanel(world) {
  return world.page.locator(`${PANEL} [role=tabpanel]`).filter({ visible: true }).first();
}

/** Open a tab of the addon panel and wait until it is selected. */
async function openPanel(world, name) {
  const tab = await panelTab(world, name);
  if (!tab.selected) {
    await world.page.locator(`${PANEL} [role=tablist]`).first().getByRole('tab').filter({ hasText: new RegExp(`^\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i') }).first().click();
  }
  await eventually(world, () => panelTabs(world), (list) => Array.isArray(list) && list.some((t) => same(t.name, name) && t.selected), () => ({
    message: `The tab "${name}" of the addon panel did not open.`,
    hint: 'Another tab kept the panel: check the tab names.',
  }));
  return activePanel(world);
}

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------

/** The rows of the controls table: name, required, kind of control, value. */
async function controlRows(world) {
  const panel = activePanel(world);
  if (!(await panel.count())) return [];
  return panel.evaluate((el) => [...el.querySelectorAll('table tbody tr')].map((row) => {
    const cells = row.querySelectorAll('td');
    if (cells.length < 2) return null;
    const nameCell = cells[0];
    const required = !!nameCell.querySelector('[title="Required"]');
    const name = [...nameCell.childNodes].map((node) => (node.getAttribute && node.getAttribute('title') === 'Required' ? '' : node.textContent)).join('').trim().split('\n')[0].trim();
    const cell = cells[cells.length - 1];
    const setter = [...cell.querySelectorAll('button')].find((b) => /^Set (boolean|string|number|object|array)/i.test(b.innerText || ''));
    const textarea = cell.querySelector('textarea');
    const select = cell.querySelector('select');
    const radios = [...cell.querySelectorAll('input[type=radio]')];
    const checks = [...cell.querySelectorAll('input[type=checkbox]:not([role=switch])')];
    const toggle = cell.querySelector('input[role=switch]');
    const range = cell.querySelector('input[type=range]');
    const number = cell.querySelector('input[type=number]');
    const color = cell.querySelector('input[placeholder="Choose color..."]');
    const text = cell.querySelector('input[type=text], input:not([type])');
    let kind = 'none';
    let value = '';
    if (setter) { kind = 'unset'; value = ''; }
    else if (textarea) { kind = 'text'; value = textarea.value; }
    else if (select) { kind = 'select'; value = select.value; }
    else if (radios.length) { kind = 'radio'; const on = radios.find((r) => r.checked); value = on ? on.value : ''; }
    else if (checks.length) { kind = 'check'; value = checks.filter((c) => c.checked).map((c) => c.value).join(', '); }
    else if (toggle) { kind = 'boolean'; value = toggle.checked ? 'true' : 'false'; }
    else if (range) { kind = 'range'; value = range.value; }
    else if (number) { kind = 'number'; value = number.value; }
    else if (color) { kind = 'color'; value = color.value; }
    else if (text) { kind = 'text'; value = text.value; }
    const options = select ? [...select.options].map((o) => o.text).filter((t) => t !== 'Choose option...') : radios.map((r) => r.value);
    return { name, required, kind, value, options, setter: setter ? setter.innerText.trim() : '' };
  }).filter(Boolean));
}

/** The row of a control by its name. Throws with the controls there are. */
async function controlRow(world, name) {
  await openPanel(world, 'Controls');
  const rows = await eventually(world, () => controlRows(world), (list) => list.length > 0, () => ({
    message: 'The controls panel lists no controls for this story.',
    hint: 'A story gets controls from its component\'s props (args); a docs page has none in the panel.',
  }));
  const index = rows.findIndex((row) => same(row.name, name));
  if (index < 0) {
    throw friendly({
      message: `The controls panel has no control "${name}". It has ${listed(rows.map((row) => row.name))}.`,
      hint: 'A control is named after its arg, as the first column of the panel shows it.',
    });
  }
  return { row: rows[index], locator: activePanel(world).locator('table tbody tr').nth(index) };
}

/**
 * Set a control to a value, the way a person does it in the panel: type in a
 * text, number or colour field, choose an option of a select or a radio
 * group, slide a range, turn a boolean on ("true") or off ("false").
 */
async function setControl(world, name, value) {
  let { row, locator } = await controlRow(world, name);
  if (row.kind === 'unset') {
    await locator.getByRole('button', { name: row.setter }).click();
    await eventually(world, () => controlRows(world), (list) => { const r = list.find((x) => same(x.name, name)); return !!r && r.kind !== 'unset'; }, () => ({
      message: `The control "${name}" stayed unset after "${row.setter}".`,
      hint: 'Check the type of the arg in the story.',
    }));
    ({ row, locator } = await controlRow(world, name));
  }
  switch (row.kind) {
    case 'text':
      await locator.locator('textarea, input').first().fill(value);
      break;
    case 'number':
    case 'range':
      await locator.locator('input[type=number], input[type=range]').first().fill(value);
      break;
    case 'color': {
      const field = locator.locator('input[placeholder="Choose color..."]').first();
      await field.fill(value);
      await field.press('Enter');
      break;
    }
    case 'select':
      if (!row.options.some((o) => same(o, value))) {
        throw friendly({ message: `The control "${name}" has no option "${value}". It has ${listed(row.options)}.`, hint: 'Choose one of the options of the arg.' });
      }
      await locator.locator('select').first().selectOption({ label: row.options.find((o) => same(o, value)) });
      break;
    case 'radio': {
      const option = row.options.find((o) => same(o, value));
      if (!option) throw friendly({ message: `The control "${name}" has no option "${value}". It has ${listed(row.options)}.`, hint: 'Choose one of the options of the arg.' });
      await locator.locator(`label[for]`).filter({ hasText: new RegExp(`^\\s*${option.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).first().click();
      break;
    }
    case 'boolean': {
      const want = /^(true|on|yes|1)$/i.test(value);
      if ((row.value === 'true') !== want) await locator.locator('label:has(input[role=switch])').first().click();
      break;
    }
    default:
      throw friendly({
        message: `The control "${name}" is a ${row.kind === 'none' ? 'control this pack cannot set (an object or a function)' : row.kind} control.`,
        hint: 'This step sets text, number, range, colour, select, radio and boolean controls.',
      });
  }
  const expected = row.kind === 'boolean' ? (/^(true|on|yes|1)$/i.test(value) ? 'true' : 'false') : value;
  await eventually(world, () => controlRows(world), (list) => { const r = list.find((x) => same(x.name, name)); return !!r && (same(r.value, expected) || (r.kind === 'select' && same(r.value, expected))); }, (list) => {
    const r = list.find((x) => same(x.name, name));
    return { message: `The control "${name}" shows "${r ? r.value : '(gone)'}" after it was set to "${value}".`, hint: 'A colour control keeps the colour as typed; a range keeps a number within its bounds.' };
  });
}

// ---------------------------------------------------------------------------
// The toolbar
// ---------------------------------------------------------------------------

/** The buttons and switches of the toolbar over the canvas: label, kind, on (for a switch). */
async function toolbarItems(world) {
  return world.page.evaluate(() => {
    const region = document.querySelector('#storybook-preview-wrapper');
    const scope = (region && region.closest('section')) || document;
    return [...scope.querySelectorAll('[role=toolbar] button[aria-label]')]
      .filter((b) => !b.closest('#storybook-panel-root') && !b.closest('#storybook-explorer-menu'))
      .map((b) => ({ label: b.getAttribute('aria-label'), kind: b.getAttribute('role') === 'switch' ? 'switch' : 'button', on: b.getAttribute('aria-checked') === 'true', text: (b.innerText || '').trim() }));
  }).catch(() => []);
}

/** A toolbar item by the start of its label ("Preview background" matches "Preview background dark"). */
async function toolbarItem(world, label) {
  const list = await eventually(world, () => toolbarItems(world), (l) => l.length > 0, () => ({ message: 'The workshop shows no toolbar over the canvas.', hint: 'The toolbar can be hidden from the settings menu; a story in isolation has none.' }));
  const item = list.find((i) => same(i.label, label)) || list.find((i) => clean(i.label).toLowerCase().startsWith(clean(label).toLowerCase()));
  if (!item) {
    throw friendly({ message: `The toolbar has no "${label}". It has ${listed(list.map((i) => i.label))}.`, hint: 'Name a tool by its tooltip ("Outline tool", "Preview background", "Viewport size").' });
  }
  return { item, locator: world.page.locator(`button[aria-label="${item.label.replace(/"/g, '\\"')}"]`).first() };
}

/** Choose an option of a toolbar menu (the background, the viewport). */
async function chooseToolbarOption(world, label, option) {
  const { locator } = await toolbarItem(world, label);
  await locator.click();
  const listbox = world.page.getByRole('listbox').filter({ visible: true }).last();
  try {
    await listbox.waitFor({ state: 'visible', timeout: budget(world) });
  } catch {
    throw friendly({ message: `"${label}" opened no list of options.`, hint: 'Only a tool with a menu (the background, the viewport) has options.' });
  }
  const options = await listbox.getByRole('option').evaluateAll((els) => els.map((el) => el.innerText.trim()));
  const found = options.find((o) => same(o, option));
  if (!found) {
    await world.page.keyboard.press('Escape');
    throw friendly({ message: `"${label}" has no option "${option}". It has ${listed(options)}.`, hint: 'The options come from the parameters of the workshop (backgrounds, viewports).' });
  }
  await listbox.getByRole('option', { name: found, exact: true }).first().click();
}

module.exports = {
  PREVIEW,
  PANEL,
  SEARCH,
  NOT_THE_WORKSHOP,
  budget,
  clean,
  listed,
  same,
  holds,
  items,
  siteRoot,
  siteUrl,
  onSite,
  eventually,
  sanitize,
  storyIndex,
  titleMatches,
  titles,
  findEntry,
  storiesOf,
  isolated,
  previewFrame,
  previewState,
  managerState,
  settled,
  onWorkshop,
  openEntry,
  openedEntry,
  entryName,
  canvas,
  docsRoot,
  canvasText,
  canvasElement,
  canvasField,
  sidebarRows,
  sidebarRow,
  nodeIds,
  fullTitle,
  setExpanded,
  reveal,
  searchResults,
  panelTabs,
  panelTab,
  activePanel,
  openPanel,
  controlRows,
  controlRow,
  setControl,
  toolbarItems,
  toolbarItem,
  chooseToolbarOption,
};
