---
"@webees/raft-design-vue": patch
---

Preserve caller attributes and slot overrides across Drawer actions, body,
overlay and close parts. Forward `ariaLabel` through the DrawerClose `asChild`
path without forcing a default label onto the caller's element, and preserve
the corresponding accessible label on an `asChild` DialogClose.
