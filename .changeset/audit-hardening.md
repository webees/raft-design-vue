---
"@webees/raft-design-vue": patch
---

Harden runtime, accessibility, and release quality:

- replace excluded upstream brand artwork with original neutral compatibility
  artwork and ship the complete bundled-font license;
- fix Unicode tag filtering, duplicate clear events, touch focus, reactive tab
  and filter state, portal focus handoff, keyboard resizing, drag cancellation,
  cross-window measurements, stale overflow titles, and browser-unsafe
  environment checks;
- align Card, Field, FilterMenu, Popover, PaneGrid, PanelStack, TabBar, and
  media components with upstream polymorphism, controlled state, attribute
  precedence, focus, keyboard, and cross-window lifecycle semantics;
- make the API check fail on unrelated type errors, normalize the lockfile to
  the configured registry, verify duplicate/unused/dependency audits in CI and
  release, and add real-browser regressions for touch, resize, and focus flows.
- add Chromium coverage for scrollbars and virtual-list anchoring, dialog and
  drawer focus/portal behavior, Select typeahead, tabs, accordions, and mobile
  navigation, plus SSR/hydration checks for source components and the built
  package root.
