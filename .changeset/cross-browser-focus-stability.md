---
"@webees/raft-design-vue": patch
---

Delegate static drawer focus restoration to the focus-scope primitive, retain
the asynchronous cleanup fallback for functional focus targets, and use the
upstream Chromium rendering flags for deterministic visual comparisons across
macOS and Linux. Make the forwarded-message fold regression independent of
platform font metrics.
