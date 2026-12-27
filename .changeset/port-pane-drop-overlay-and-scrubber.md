---
"@webees/raft-design-vue": minor
---

Port `PaneDropOverlay` and `Scrubber` from upstream:

- `PaneDropOverlay` with `paneDropZone`, `paneDropArea`, `PANE_DROP_EDGE`,
  default messages and portal support through the overlay portal container.
- `Scrubber` with `ScrubberControl`, `ScrubberThumb`, `ScrubberBuffered`,
  `ScrubberIndicator`, `ScrubberMarkers`, `ScrubberMarker` and
  `ScrubberDraftMarker` on Reka UI's Slider, including keyboard stepping,
  aria value text and click/drag seeking.
- Component coverage is now 109 / 116.
