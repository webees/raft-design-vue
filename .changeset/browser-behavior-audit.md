---
"@webees/raft-design-vue": patch
---

Expand real-Chromium regression coverage and fix the defects it exposed:

- fix menu positioning against title-bar and corner insets, keyboard resizing,
  touch drag cancellation, pointer cleanup, and frame collision boundaries;
- repair reactive tabs and forwarded galleries, mobile list viewport exposure,
  composer suggestion attributes and focus retention, and message/tab ARIA
  cleanup;
- align app-shell and app-rail replacement semantics, form/media update
  behavior, popover arrow defaults, and component attribute precedence;
- add focused unit and browser tests for meter rendering and video presented
  frame callbacks, raising coverage above the configured 75/60/74/77 floors.
