---
"@webees/raft-design-vue": minor
---

Port `VideoControls` and its playback helpers from upstream:

- `VideoControls`, `VideoControlsRow`, `VideoControlsSpacer` and
  `VideoControlsButton`, with docked and overlay placements.
- Vue composables `useVideoPlayback`, `useVideoTime`, `useVideoShortcuts`,
  `useVideoControlsMenuFocus` and the presented-frame helpers
  (`videoFrameTime`, `shownTime`, `frameIndexAt`, `watchPresentedFrame`, …).
- Component coverage is now 110 / 116.
