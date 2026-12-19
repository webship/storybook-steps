'use strict';

// The docs page of a component (and a docs page of its own): its title and
// description, the stories it shows with their code, and the args table that
// documents the component's props. Then the story index every workshop
// serves, the kind of build that serves it, and every story rendered once.

const { When, Then } = require('@cucumber/cucumber');
const { gotoUrl, friendly } = require('webship-js/tests/step-definitions/webship');
const {
  clean,
  listed,
  same,
  holds,
  items,
  siteUrl,
  eventually,
  storyIndex,
  findEntry,
  titleMatches,
  titles,
  previewState,
  managerState,
  settled,
  onWorkshop,
  docsRoot,
} = require('./workshop-helpers');

/** What the open docs page shows: its title, its headings, the rows of its args table, its code blocks. */
async function docsPage(world) {
  const state = await previewState(world);
  if (!state || !state.docs) return null;
  return docsRoot(world).evaluate((el) => ({
    title: (el.querySelector('h1') || {}).innerText || '',
    stories: [...el.querySelectorAll('h3')].map((h) => h.innerText.trim()),
    headings: [...el.querySelectorAll('h1, h2, h3')].map((h) => h.innerText.trim()),
    text: el.innerText || '',
    args: [...el.querySelectorAll('table.docblock-argstable tbody tr')].map((tr) => {
      const cells = tr.querySelectorAll('td');
      const name = cells[0] ? cells[0].innerText.replace(/\*\s*$/, '').trim() : '';
      return {
        name,
        required: !!(cells[0] && /\*\s*$/.test(cells[0].innerText)),
        description: cells[1] ? cells[1].innerText.trim() : '',
        default: cells[2] ? cells[2].innerText.trim() : '',
      };
    }).filter((r) => r.name),
    code: [...el.querySelectorAll('pre')].map((pre) => pre.innerText),
  })).catch(() => null);
}

/** Wait for the docs page to show, and read it. */
async function onDocs(world) {
  await onWorkshop(world);
  return eventually(world, () => docsPage(world), (d) => !!d && !!d.title, () => ({
    message: `The workshop shows no docs page (${world.page.url()}).`,
    hint: 'Open the docs page of a component first.',
  }));
}

/**
 * The title (the first heading) of the open docs page.
 *
 * Example #1: Then the docs page should have the title "Button"
 * Example #2: And the docs page should have the title "Component workshop"
 * Example #3: Then the docs page should have the title "Login form"
 * Example #4: And the docs page should have the title "Alert"
 * Example #5: Then the docs page should have the title "Badge"
 */
Then(/^the docs page should have the title "([^"]*)"$/, async function (title) {
  await onDocs(this);
  await eventually(this, () => docsPage(this), (d) => d && same(d.title, title), (d) => ({
    message: `Expected the docs page to have the title "${title}", but its title is "${d ? d.title : ''}".`,
    hint: 'A component\'s docs page is titled after the component; a page of its own after its first heading.',
  }));
});

/**
 * The open docs page shows a text (a description, a paragraph of a docs file).
 *
 * Example #1: Then the docs page should show "A button for the one action a person takes next."
 * Example #2: And the docs page should show "Open a story in the sidebar"
 * Example #3: Then the docs page should show "A sign-in form that checks its own fields."
 * Example #4: And the docs page should show "Stories"
 * Example #5: Then the docs page should show "The text on the button."
 */
Then(/^the docs page should show "([^"]*)"$/, async function (text) {
  await onDocs(this);
  await eventually(this, () => docsPage(this), (d) => d && holds(d.text, text), (d) => ({
    message: `Expected the docs page to show "${text}". It shows "${clean(d ? d.text : '').slice(0, 200)}".`,
    hint: 'A component\'s description comes from the comment above the component.',
  }));
});

/**
 * The stories the docs page shows under "Stories", in their order (the first
 * story shows on top without a heading).
 *
 * Example #1: Then the docs page should show the stories "Primary, Secondary, Danger, Disabled"
 * Example #2: And the docs page should show the stories "Empty, Signed In, Missing Password"
 * Example #3: Then the docs page should show the stories "Default, Empty, Low Contrast"
 * Example #4: And the docs page should show the stories "Info, Success, Error, Dismissed"
 * Example #5: Then the docs page should show the stories "Primary, Secondary, Danger, Disabled"
 */
Then(/^the docs page should show the stories "([^"]*)"$/, async function (list) {
  await onDocs(this);
  const wanted = items(list);
  await eventually(this, () => docsPage(this), (d) => d && d.stories.length === wanted.length && d.stories.every((s, i) => same(s, wanted[i])), (d) => ({
    message: `Expected the docs page to show the stories ${listed(wanted)}, in that order. It shows ${listed(d ? d.stories : [])}.`,
    hint: 'The docs page lists every story of the component under "Stories".',
  }));
});

/**
 * The props the args table of the docs page documents, in their order.
 *
 * Example #1: Then the args table should list "label, variant, size, disabled, onClick"
 * Example #2: And the args table should list "heading, onLogin"
 * Example #3: Then the args table should list "label, count, backgroundColor, color"
 * Example #4: And the args table should list "tone, title, message, dismissible, onDismiss"
 * Example #5: Then the args table should list "label, variant, size, disabled, onClick"
 */
Then(/^the args table should list "([^"]*)"$/, async function (list) {
  await onDocs(this);
  const wanted = items(list);
  await eventually(this, () => docsPage(this), (d) => d && d.args.length === wanted.length && d.args.every((r, i) => same(r.name, wanted[i])), (d) => ({
    message: `Expected the args table to list ${listed(wanted)}, in that order. It lists ${d && d.args.length ? listed(d.args.map((r) => r.name)) : 'nothing (no args table)'}.`,
    hint: 'The args table comes from the component\'s props and their comments.',
  }));
});

/**
 * A row of the args table: its description, its default, or that it is required.
 *
 * Example #1: Then the args table should describe "label" as "The text on the button."
 * Example #2: And the args table should show the default "'medium'" for "size"
 * Example #3: Then the args table should mark "label" as required
 * Example #4: And the args table should show the default "false" for "disabled"
 * Example #5: Then the args table should describe "onLogin" as "Called with the user name"
 */
Then(/^the args table should (?:describe "([^"]*)" as "([^"]*)"|show the default "([^"]*)" for "([^"]*)"|mark "([^"]*)" as required)$/, async function (dName, description, defaultValue, defName, reqName) {
  const name = dName || defName || reqName;
  await onDocs(this);
  await eventually(this, () => docsPage(this), (d) => {
    const row = d && d.args.find((r) => same(r.name, name));
    if (!row) return false;
    if (dName) return holds(row.description, description);
    if (defName) return clean(row.default) === clean(defaultValue);
    return row.required;
  }, (d) => {
    const row = d && d.args.find((r) => same(r.name, name));
    return {
      message: !row
        ? `The args table has no row "${name}". It lists ${listed(d ? d.args.map((r) => r.name) : [])}.`
        : (dName ? `The args table describes "${name}" as "${clean(row.description)}", not "${description}".`
          : (defName ? `The args table shows the default "${row.default}" for "${name}", not "${defaultValue}".` : `The args table does not mark "${name}" as required.`)),
      hint: 'The description is the comment above the prop; the default comes from the component\'s parameters.',
    };
  });
});

/**
 * Show the code of a story on the docs page ("Show code"); the first story
 * is the one on top.
 *
 * Example #1: When I show the code of the story "Primary" on the docs page
 * Example #2: And I show the code of the story "Danger" on the docs page
 * Example #3: When we show the code of the story "Signed In" on the docs page
 * Example #4: And I show the code of the story "Default" on the docs page
 * Example #5: When I show the code of the story "Info" on the docs page
 */
When(/^(I |we )*show the code of the story "([^"]*)" on the docs page$/, async function (pronounCase, name) {
  const d = await onDocs(this);
  const root = docsRoot(this);
  const heading = root.locator('h3').filter({ hasText: new RegExp(`^\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).first();
  let button;
  if (await heading.count()) {
    button = heading.locator('xpath=following::button[normalize-space(.)="Show code"][1]');
  } else {
    throw friendly({ message: `The docs page shows no story "${name}". It shows ${listed(d.stories)}.`, hint: 'Name a story as its heading reads under "Stories".' });
  }
  const before = d.code.length;
  await button.click();
  await eventually(this, () => docsPage(this), (now) => now && now.code.length > before, () => ({
    message: `"Show code" of the story "${name}" showed no code.`,
    hint: 'The code shows under the story once "Show code" is pressed; it reads "Hide code" then.',
  }));
});

/**
 * The code a docs page shows holds a text.
 *
 * Example #1: Then the code on the docs page should contain "label=\"Delete\""
 * Example #2: And the code on the docs page should contain "<Button"
 * Example #3: Then the code on the docs page should contain "variant=\"danger\""
 * Example #4: And the code on the docs page should contain "<LoginForm"
 * Example #5: Then the code on the docs page should contain "count={3}"
 */
Then(/^the code on the docs page should contain "((?:[^"\\]|\\.)*)"$/, async function (text) {
  const wanted = text.replace(/\\"/g, '"');
  await onDocs(this);
  await eventually(this, () => docsPage(this), (d) => d && d.code.some((c) => c.includes(wanted)), (d) => ({
    message: `Expected the code on the docs page to contain "${wanted}". It shows ${d && d.code.length ? d.code.map((c) => `"${clean(c).slice(0, 120)}"`).join(', ') : 'no code'}.`,
    hint: 'Show the code of a story first; the code follows the story\'s args.',
  }));
});

// ---------------------------------------------------------------------------
// The story index and the build
// ---------------------------------------------------------------------------

/**
 * How many stories (or docs pages) the story index of the workshop holds.
 *
 * Example #1: Then the story index should hold 14 stories
 * Example #2: And the story index should hold 5 docs pages
 * Example #3: Then the story index should hold 14 stories
 * Example #4: And the story index should hold 1 docs page
 * Example #5: Then the story index should hold 5 docs pages
 */
Then(/^the story index should hold (\d+) (stor(?:y|ies)|docs pages?)$/, async function (count, kind) {
  const type = kind.startsWith('stor') ? 'story' : 'docs';
  const index = await storyIndex(this, true);
  const found = index.filter((e) => e.type === type);
  if (found.length !== Number(count)) {
    throw friendly({
      message: `Expected the story index to hold ${count} ${type === 'story' ? 'stories' : 'docs pages'}, but it holds ${found.length}: ${listed(found.map((e) => `${e.title} - ${e.name}`))}.`,
      hint: 'The index (index.json) lists every story and docs page the build found.',
    });
  }
});

/**
 * The story index holds a story of a component, optionally with a tag.
 *
 * Example #1: Then the story index should hold the story "Primary" of "Components/Button"
 * Example #2: And the story index should hold the story "Signed In" of "Login form" with the tag "play-fn"
 * Example #3: Then the story index should hold the story "Low Contrast" of "Badge"
 * Example #4: And the story index should hold the story "Default" of "Badge" with the tag "autodocs"
 * Example #5: Then the story index should hold the story "Dismissed" of "Alert" with the tag "play-fn"
 */
Then(/^the story index should hold the story "([^"]*)" of "([^"]*)"(?: with the tag "([^"]*)")?$/, async function (name, title, tag) {
  const entry = await findEntry(this, title, name, 'story');
  if (tag && !entry.tags.includes(tag)) {
    throw friendly({
      message: `The story "${entry.name}" of "${entry.title}" has the tags ${listed(entry.tags)}, not "${tag}".`,
      hint: 'A story takes the tags of its component and its own; a play function adds "play-fn".',
    });
  }
});

/**
 * The story index does not hold a component or a story.
 *
 * Example #1: Then the story index should not hold "Components/Modal"
 * Example #2: And the story index should not hold the story "Huge" of "Button"
 * Example #3: Then the story index should not hold "Tooltip"
 * Example #4: And the story index should not hold the story "Loading" of "Login form"
 * Example #5: Then the story index should not hold "Forms/Search"
 */
Then(/^the story index should not hold (?:the story "([^"]*)" of )?"([^"]*)"$/, async function (name, title) {
  const index = await storyIndex(this, true);
  const found = index.filter((e) => titleMatches(e, title) && (!name || (e.type === 'story' && same(e.name, name))));
  if (found.length) {
    throw friendly({
      message: `Expected the story index not to hold ${name ? `the story "${name}" of ` : ''}"${title}", but it holds ${listed(found.map((e) => `${e.title} - ${e.name}`))}.`,
      hint: 'The index lists what the build found in the story files.',
    });
  }
});

/**
 * The components (titles) of the story index, in their order.
 *
 * Example #1: Then the story index should list the titles "Introduction, Components/Alert, Components/Badge, Components/Button, Forms/Login form"
 * Example #2: And the story index should list the titles "Introduction, Components/Alert, Components/Badge, Components/Button, Forms/Login form"
 * Example #3: Then the story index should list the titles "Components/Button"
 * Example #4: And the story index should list the titles "Introduction, Components/Button"
 * Example #5: Then the story index should list the titles "Introduction, Components/Alert, Components/Badge, Components/Button, Forms/Login form"
 */
Then(/^the story index should list the titles "([^"]*)"$/, async function (list) {
  const wanted = items(list);
  const got = titles(await storyIndex(this, true));
  if (got.length !== wanted.length || !got.every((t, i) => same(t, wanted[i]))) {
    throw friendly({ message: `Expected the story index to list ${listed(wanted)}, in that order. It lists ${listed(got)}.`, hint: 'The index is sorted the way the sidebar shows it.' });
  }
});

/**
 * The workshop is served from a static build (the files a build writes) or
 * from its development server.
 *
 * Example #1: Then the workshop should be served from a static build
 * Example #2: And the workshop should be served from its development server
 * Example #3: Then the workshop should be served from a static build
 * Example #4: But the workshop should be served from its development server
 * Example #5: And the workshop should be served from a static build
 */
Then(/^the workshop should be served from (a static build|its development server)$/, async function (kind) {
  await onWorkshop(this);
  const s = await managerState(this);
  const want = kind === 'a static build' ? 'PRODUCTION' : 'DEVELOPMENT';
  if (!s || s.configType !== want) {
    throw friendly({
      message: `Expected the workshop to be served from ${kind}, but it is served ${s && s.configType === 'PRODUCTION' ? 'from a static build' : (s && s.configType === 'DEVELOPMENT' ? 'from its development server' : 'by something that is not a workshop')}.`,
      hint: 'A static build (the build command\'s output folder) is what a team publishes; the development server reloads on every change.',
    });
  }
});

/**
 * Open every story of the index on its own page, one by one, and check that
 * each renders without the error display: a smoke test of the whole workshop.
 *
 * Example #1: Then every story should render without an error
 * Example #2: And every story should render without an error
 * Example #3: Then every story should render without an error
 * Example #4: But every story should render without an error
 * Example #5: And every story should render without an error
 */
Then(/^every story should render without an error$/, async function () {
  const index = await storyIndex(this, true);
  const stories = index.filter((e) => e.type === 'story');
  const failed = [];
  for (const entry of stories) {
    await gotoUrl(this.page, siteUrl(this, `/iframe.html?id=${entry.id}&viewMode=story`));
    const s = await settled(this).catch((error) => ({ preview: { mode: 'error', error: error.message } }));
    if (s.preview.mode === 'error') failed.push(`${entry.title} - ${entry.name}: ${clean(s.preview.error).split('. ')[0]}`);
  }
  if (failed.length) {
    throw friendly({
      message: `${failed.length} of ${stories.length} stories did not render:\n    ${failed.join('\n    ')}`,
      hint: 'Open each one in the workshop and read the browser console.',
    });
  }
  if (!stories.length) throw friendly({ message: 'The story index holds no stories.', hint: 'Check the stories pattern of the workshop\'s configuration.' });
});

module.exports = {};
