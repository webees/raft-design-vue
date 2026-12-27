# Upstream sync

**English** | [简体中文](../zh/upstream-sync.md)

## Pinned upstream

`tooling/upstream/upstream.lock.json` records the exact commit this port is
measured against. Today: `botiverse/raft-design@828a97be`. Every synced file
also stores its SHA-256, so partial edits are detectable.

## What is synced

Synced inputs must never be hand-edited:

- `design/**` Markdown and font files (upstream documentation, English only)
- `tokens.json`, `themes.json`, the upstream fonts CSS and their generated
  foundation/theme CSS inputs
- `tooling/upstream/UPSTREAM-LICENSE` and `UPSTREAM-NOTICE.md`
- upstream `packages/ui/src/styles.css`, normalized into
  `packages/ui/src/upstream-styles.css` with a pinned-commit header; inspect
  `tooling/upstream/src/sync.ts` for the exact normalization

Hand-written code is never overwritten: `packages/ui/src/components/**`,
`apps/docs/**`, `tooling/**` and all tests are owned by this repository.

## Commands

```bash
bun run fetch:upstream   # materialize the pinned snapshot only (CI uses this)
bun run sync:upstream    # fetch the pinned commit (or latest) and update inputs
bun run check:upstream   # report drift against upstream main
bun run check:parity     # component coverage: 118 / 118 (0 planned), no untracked local dirs
bun run check:audit      # recipe, class-token and prop parity against the snapshot
```

## Update procedure

1. `bun run sync:upstream` — update the lockfile, `design/`, tokens, themes and
   synced CSS.
2. Review the generated diff. Regenerate tokens with `bun run build:tokens`.
3. Run `bun run verify`.
4. Port any new upstream component or recipe the checks flag.
5. Add a changeset for user-visible changes and commit with `-s`.

`check:parity` fails when an upstream component directory exists without a
local Vue counterpart (and when a local component is not in the manifest).
`check:audit` compares recipe class strings and prop tables; it distinguishes
intentional differences from drift.

## Known differences (intentional)

- Reka UI replaces Base UI as the headless layer.
- Base UI's second `ChangeEventDetails` callback argument (for example
  `onValueChange(value, details)` and `onOpenChange(open, details)`) is not
  forwarded by Reka-backed callbacks; the Vue props receive the value only.
- Lucide Vue Next replaces Lucide React for icons.
- Fonts are bundled locally instead of loaded from a CDN.
- Upstream Raft logo, Agent sprites, reaction artwork and Otter illustration
  files are not shipped; compatibility-named logo/Otter components use original
  neutral artwork authored for this port.
- `Dialog` draws a phone sheet inside a Reka `DialogContent`, which has no
  `Portal` boundary equivalent to Base UI's `Popup.sheet`. Sheet positioning
  uses `data-sheet` styles, so fixed-position children align with the card
  rather than the sheet frame.
- `DialogNav` maps upstream's `render` prop to `ScrollArea`'s `as`.
- Drag placeholders use `DropPlaceholder` (`SortableTabs`, `DraggedSlot`)
  instead of upstream's `PLACE_STYLE`, so animation frames differ slightly.
- Drag uses a local pointer/keyboard engine instead of dnd-kit. The overlay
  still settles with the shared `DRAG_SETTLE` token (160 ms) by transitioning
  `left`/`top` to the droppable (drop) or origin (cancel), and skips the glide
  under `prefers-reduced-motion`.
- Reka portals expose `--reka-*` variables; `Popover`, `Tooltip`,
  `PreviewCard`, `Select` and `Combobox` alias them to upstream's
  `--available-width/-height`, `--anchor-width` and `--transform-origin`.
- Reka measures `CollapsibleContent` as `--reka-collapsible-content-height`;
  `MessageActionCard` aliases it to `--collapsible-panel-height` and keeps the
  upstream transition, including keyframes for `starting-style`/`ending-style`.
- Base UI's `data-open`, `data-closed` and `data-panel-open` become Reka's
  `data-state="open|closed"`; recipes keep the upstream selector for string
  parity and add the `data-[state=...]` equivalent.
- `SelectContent` opens its own portal, so wrapping it in `SelectPortal` is
  valid but optional.
- `ComboboxList` renders inside a scroll-area frame with absolute gutters;
  `ComboboxContent` aliases Reka's `--reka-combobox-content-*` variables.
- Frame popups use the same computed rect boundary as upstream. floating-ui
  accepts a rect at runtime; Reka's prop type only names elements, so the
  public `collisionBoundary` prop stays `Element | Element[]` and the internal
  frame rect is passed through unchanged.
- Dialogs and alert dialogs reset the sheet scope for their own children, so a
  dialog opened inside a sheet renders as a plain dialog, matching upstream's
  `DialogSheetReset`.
- Menu popups use the local `MenuScroll` frame (`ScrollArea` + fade +
  pinned-footer host) instead of Base UI's built-in menu scroll, and
  `DropdownMenuPinnedFooter` / `ContextMenuPinnedFooter` render through
  `MenuPinnedFooter`.
- Popup anchor hiding sets `data-anchor-hidden` from `usePopupPositioner`
  rather than Base UI's internal anchor tracking.
- All 118 upstream component directories are ported. The recently completed
  batch includes `Quote`, `SiteDomain`, `Timecode`, `PageLoadingLine`, `Pane`,
  `PaneDropOverlay`, `Scrubber`, `VideoControls`, `Tab`, `TabBar`, `TagFilter`,
  `PanelStack`, `PaneGrid`, `FilterMenu`, `CornerTag`, `OriginBand` and
  `AvatarOrigin`.

## Why not track `main` directly

A moving upstream makes visual diffs, declaration snapshots and prop tables
non-reproducible. Pinning gives every check a stable oracle; upgrading is an
explicit commit that updates the lockfile and the audit baseline together.
