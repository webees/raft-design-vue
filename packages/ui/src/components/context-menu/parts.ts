import {
  ContextMenuLabel as RekaContextMenuLabel,
  ContextMenuRadioGroup as RekaContextMenuRadioGroup,
  ContextMenuSeparator as RekaContextMenuSeparator,
  ContextMenuSub as RekaContextMenuSub,
} from "reka-ui";

import { createRekaRadioGroup } from "../../lib/reka-radio-group";
import { fixedPartFactory, rekaPart } from "../../lib/slot-part";
import { contextMenu } from "./context-menu.variants";

const part = fixedPartFactory(contextMenu);

export const ContextMenuRadioGroup = createRekaRadioGroup({
  name: "RaftContextMenuRadioGroup",
  component: RekaContextMenuRadioGroup,
  dataSlot: "context-menu-radio-group",
  classes: (className) => contextMenu().radioGroup({ className }),
});
export const ContextMenuFooter = part("ContextMenuFooter", "footer");
export const ContextMenuItemLabel = part("ContextMenuItemLabel", "itemLabel", "span");
export const ContextMenuLabel = rekaPart(
  "RaftContextMenuLabel",
  RekaContextMenuLabel,
  "context-menu-label",
  (className) => contextMenu().label({ className }),
);
export const ContextMenuPopup = part("ContextMenuPopup", "content", "div", {
  dataSlot: "context-menu-content",
});
export const ContextMenuSeparator = rekaPart(
  "RaftContextMenuSeparator",
  RekaContextMenuSeparator,
  "context-menu-separator",
  (className) => contextMenu().separator({ className }),
);
export const ContextMenuShortcut = part("ContextMenuShortcut", "shortcut", "span");
export const ContextMenuSubmenu = rekaPart(
  "RaftContextMenuSubmenu",
  RekaContextMenuSub,
  "context-menu-submenu",
);
