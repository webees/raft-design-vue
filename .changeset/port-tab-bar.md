---
"@webees/raft-design-vue": minor
---

Port `Tab` and `TabBar` from upstream:

- `Tab` with icon, reference splitting, site domain, insecure/waiting badges,
  unread dot, close button and keyboard/middle-click/touch-hold close and menu
  gestures.
- `TabBar` with fit measurement, overflow menu, drop line, All tabs menu,
  new-tab and maximize/restore actions, plus the `fit-tabs` helpers.
- `DropdownMenuItemCount` now renders through `Badge`; `ContextMenu` accepts
  `pressOpenDelay` and `ContextMenuContent` accepts `finalFocus`.
- Component coverage is now 112 / 116.
