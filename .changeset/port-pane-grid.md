---
"@webees/raft-design-vue": minor
---

Port `PaneGrid` from upstream:

- Cells lay out through the resizable primitives in px units, with a handle
  between cells unless a side is `fixed`, a `layoutKey` remount and px `onResize`
  reporting for seams someone dragged or nudged.
- `maximized` fills the grid with one cell, keeps `keepWhenMaximized` cells at
  their saved size beside it, and hides the rest while keeping them mounted;
  vertical grids stack.
- `ResizableGroup` and `ResizablePanel` now honour a caller's `data-slot`.
- Component coverage is now 115 / 116.
