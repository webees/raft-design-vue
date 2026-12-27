---
"@webees/raft-design-vue": patch
---

Render the caller's element as the actual Button root when `asChild` is used,
while keeping the loading and content wrappers inside it. Reuse the shared
button interaction state so non-native asChild controls get keyboard and
`aria-disabled` semantics and infer `nativeButton` from the child before the
`as` fallback.
