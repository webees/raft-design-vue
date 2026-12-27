---
"@webees/raft-design-vue": patch
---

Restore an explicit drawer focus target after the focus scope has already
prevented close, preserve caller cancellation, and retain the asynchronous
cleanup fallback. Use the upstream Chromium rendering flags for deterministic
visual comparisons across macOS and Linux, and make the forwarded-message fold
regression independent of platform font metrics.
