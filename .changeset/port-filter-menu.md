---
"@webees/raft-design-vue": minor
---

Port `FilterMenu` from upstream:

- Desktop opens a two-level popover: search every field at once, open one
  field's values beside the list, and keep the list open while choosing.
- Applied chips show one field each, open their values, clear one field, and
  remember focus while the caller removes or clears chips.
- On a phone the same fields open in a bottom sheet, with a value page, Back,
  Done, and 44px rows.
- Component coverage is now 116 / 116.
