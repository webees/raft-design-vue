---
"@webees/raft-design-vue": patch
---

Render nested arrays and fragments inside TabBar overflow icons without
misinterpreting them as component definitions, and collect nested tab children
from fragments and render arrays. Measure and observe TabBar through the
element owner window so iframe and other document realms use the correct
styles, timers, and ResizeObserver.
