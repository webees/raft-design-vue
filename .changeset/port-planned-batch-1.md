---
"@webees/raft-design-vue": minor
---

Port the first batch of planned upstream components to Vue:

- `Quote`, `SiteDomain`, `Timecode` (`Timecode`, `TimecodeCurrent`,
  `TimecodeDuration`, `formatTimecode`, `timecodeDateTime`),
  `PageLoadingLine` (with its timing constants) and
  `Pane` (`PaneRoot`, `PaneToolRow`, `PaneBody`).
- `DropdownMenuContent` gains `finalFocus` so panes can keep focus where the
  chosen item moved it.
- Component coverage is now 107 / 116.
