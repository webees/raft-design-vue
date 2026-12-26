---
"@webees/raft-design-vue": minor
---

Enforce the documented static audit through `check:static`, make the test suite
deterministic under coverage (clean DOM between tests and wait for the sheet
footer teleport), and add coverage thresholds to CI.

Fix the dialog sheet body-end button content, keep controlled checkboxes
controlled, add the upstream `readOnly` checkbox prop, and restore
`ComboboxSelectProps`'s `Multiple` generic with precise option callback types.
