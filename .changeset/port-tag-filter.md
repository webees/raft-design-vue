---
"@webees/raft-design-vue": minor
---

Port `TagFilter`, `TagFilterTrigger`, `TagFilterTag`, `TagFilterMore`,
`TagFilterClear`, `ComboboxTagFilter` and `fitTagCount` from upstream:

- Grouped and flat option lists, accent- and punctuation-insensitive search,
  responsive (`maxTagCount="responsive"`) and fixed tag counts, clearable
  chips and FitToolbar `tags` / `label` steps.
- Combobox additions: `disabled` in context, `position="popper"` and `anchor`
  reference on content, `data-slot` overrides on chip / chip-remove / clear,
  default `tabindex="-1"` on chip remove, slot children on trigger count, and
  exposed `highlightFirstItem` / `highlightSelected`.
- `PickerTriggerButton` exposes its button element for focus management.
- Component coverage is now 113 / 116.
