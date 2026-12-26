---
"@webees/raft-design-vue": patch
---

Fix the API-surface checker and props generator so they resolve public types
through `export *` and type-only aliases instead of inspecting barrel syntax
with a regular expression:

- cover all 1,116 upstream public types and generate 929 props aliases;
- add the missing `SearchEntityResultSubtitle` and muted text-state behavior,
  keeping `SearchEntityResultDescription` as a deprecated alias;
- fail closed when the upstream snapshot is missing instead of skipping props
  generation and reporting success;
- make `check:docs-links` fail when generated rewrites are pending and cover
  its policy with Bun-native tooling tests in `verify`;
- make the behavior-marker diff understand owner-window wrappers and excluded
  upstream files, then enforce its 116/116 result with `check:behavior`;
- add tooling and component regressions for star re-exports, missing inputs,
  upstream data slots, and muted state.
