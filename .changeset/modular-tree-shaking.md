---
"@webees/raft-design-vue": patch
---

Emit modular ESM from Rslib so consumer bundlers tree-shake unused components
instead of retaining the complete library. Add Rsbuild-backed tree-shaking and
gzip budget checks to `verify`, measured against production-minified consumer
bundles and the published stylesheet, and rename the tab helper module to avoid
a case-insensitive output-file collision.
