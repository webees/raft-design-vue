---
"@webees/raft-design-vue": patch
---

Run every local script through Bun (library and docs maintenance scripts,
vitest, vue-tsc and Tailwind entry points), drop `setup-node` from CI, and keep
npm only for `changeset publish` and npm provenance in the release workflow.
The docs app now auto-imports Raft components with
`unplugin-vue-components/rspack`, removing the manual gallery import list.
