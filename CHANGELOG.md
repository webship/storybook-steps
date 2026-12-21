# Changelog

## 2.0.1 (2026-12-21)

- Every wait follows the webship-js steps standard (#3): no swallowed errors, the checks wait with webship-js's `eventually` instead of a
  loop with a pause, and their length comes from `waitBudget` (`worldParameters.timeouts.step`, or `minWaitTime.page`
  when longer) instead of a time written in the code. Every step phrase is unchanged.

## 2.0.0

- First release: steps for the sidebar (the tree, expanding and collapsing, the open entry, the search), opening a
  story or a docs page (by address, with args, or through the tree), the canvas (text, elements, typing and clicking,
  styles, a story in isolation, the error display), the toolbar (reload, backgrounds, viewports, the outline, grid and
  measure switches, the globals the address keeps), the controls (text, select, radio, boolean, range and colour args,
  reset, the args the address keeps), the actions log, the interactions of a play function, the accessibility checks,
  the docs page (title, stories, args table, code) and the story index of a static build or a development server, all
  waited on through the workshop's own signals; a test workshop of our own components, a build script for a DDEV
  project (or this machine's Node.js), features, must-fail checks and CI on two releases, Node.js 24 and 26.
