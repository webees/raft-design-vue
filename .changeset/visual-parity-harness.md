---
"@webees/raft-design-vue": patch
---

Add a deterministic Rsbuild visual comparison suite covering every locked
upstream `vcase` composition in light and dark themes, and run it from
`verify`. Remove the implicit arrow from `PopoverContent` to match the upstream
API, expose switch checked/unchecked state attributes for recipe selectors, and
honor `AlertDialogContent` initial-focus overrides when Reka's built-in focus
scope would otherwise win.
