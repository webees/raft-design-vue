---
"@webees/raft-design-vue": patch
---

Fix the forwarded-bundle footer action's `expandedContent` default so an
expanded action with no prop renders its `expanded` slot instead of an empty
node, and add regression coverage for controlled, uncontrolled, and
click-prevented states.

Pass scrubber marker slots as Vue slot functions to remove the runtime
`Non-function value` warning, and cover unknown-duration and out-of-range
scrubber values.
