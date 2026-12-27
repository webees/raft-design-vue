---
"@webees/raft-design-vue": patch
---

Harden cross-window DOM checks, observers, timers, and lifecycle cleanup in
touch press, overflow edges, stacked actions, label/value fitting, popup
boundaries, anchor dismissal, truncation isolation and state-attribute
mirroring. Keep DialogFooter stacked measurement reactive when its start slot
changes, and prevent Tooltip touch handling from swallowing timestamp-zero
events without an active long press.

Raise the coverage floor to 76% statements / 61% branches / 75% functions / 78%
lines.
