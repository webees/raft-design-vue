---
"@webees/raft-design-vue": patch
---

- Add Firefox and WebKit browser-test scripts and a CI browser matrix while
  keeping Chromium as the required gate.
- Restore the scroll position when WebKit reveals a retained focused virtual
  row, and restore composer caret placement before the next keystroke.
- Normalize PaneGrid sizes for Reka's percentage splitter while continuing to
  report pixel sizes to callers.
- Defer ResizeObserver-driven layout updates in forwarded bundles and drag
  tracking to avoid browser resize loops.
- Remove Vue warnings from dialog sheet headers, message reference marks, and
  dialog/drawer test fixtures.
