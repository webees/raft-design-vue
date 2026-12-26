---
"@webees/raft-design-vue": minor
---

Port `PanelStack`, `PanelStackPage`, `PanelStackBack`, `formatPanelStack`,
`parsePanelStack` and the panel-stack recipe from upstream:

- Pages share one grid cell; pushed pages slide in over their parent, popped
  pages stay to slide out, reduced motion drops the slide.
- Back, Escape, focus handoff (heading or remembered opener), inert pages,
  end-of-slide cleanup and the stack depth / missing-page / missing-Back dev
  warnings.
- `onSheetSurface` is now shared from the panel variants.
- Component coverage is now 114 / 116.
