---
"@webees/raft-design-vue": patch
---

Harden interactive contracts uncovered by the next audit batch:

- keep `SelectActionItem` sentinels out of single and multiple selection values,
  preserve caller-owned attributes across Select and Dropdown Menu parts, and
  keep option labels linked to their actual text IDs;
- resolve `BannerAction` to its DOM element so responsive action wrapping can
  observe and measure the rendered banner;
- scope VirtualList iOS momentum timers to the list's owner window;
- cover sidebar composition parts, VirtualList platform detection and iOS
  momentum, option wiring, menu actions, and responsive banner wrapping,
  including Firefox and WebKit browser runs for the changed interaction paths.

Raise the coverage floor to 80% statements / 64% branches / 80% functions /
82% lines.
