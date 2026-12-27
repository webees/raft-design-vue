---
"@webees/raft-design-vue": patch
---

Bind file-audit evidence to local content, upstream, dependency, rule, and
generator inputs. Upstream or shared-input changes now reopen affected files
and related completed tasks without silently clearing pending state. Schema v1
records migrate with their historical metadata preserved for explicit re-review,
and the review CLI now requires reviewer provenance and rechecks inputs before
atomically writing the ledger.
