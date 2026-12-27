---
"@webees/raft-design-vue": patch
---

Add Chromium interaction-performance baselines for typing, keyboard resize,
keyboard drag, Popover lifecycles and theme toggles, and ship both performance
reports through `test:performance` with dated evidence JSON.

Harden upstream synchronization with snapshot completion markers, interrupted
sync detection, stale-file pruning and deterministic integrity checks so a
failed sync cannot leave a partial working tree accepted as up to date.
