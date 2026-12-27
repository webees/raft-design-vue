---
"@webees/raft-design-vue": patch
---

Sync with upstream `botiverse/raft-design@e4127e8`:

- Keep `data-anchor-hidden` off and popups open while WebKit's visual viewport
  is panned (the iOS keyboard), holding the panned state for two frames after
  the pan settles; popup anchor dismiss also re-checks on style changes.
- Track the upstream `FitToolbar` split into `fit-toolbar` and
  `fit-toolbar-controls` (same public exports) and refresh synced docs and
  styles.
- Port `Quote` (component coverage 103 / 116).
