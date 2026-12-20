import { PopoverAnchor as RekaPopoverAnchor } from "reka-ui";

import { fixedPartFactory, rekaPart } from "../../lib/slot-part";
import { popover } from "./popover.variants";

const part = fixedPartFactory(popover);

export const PopoverBackdrop = part("PopoverBackdrop", "backdrop");
export const PopoverBody = part("PopoverBody", "body");
export const PopoverHeader = part("PopoverHeader", "header");
export const PopoverTitle = part("PopoverTitle", "title", "h2");
export const PopoverActions = part("PopoverActions", "actions");
export const PopoverDescription = part("PopoverDescription", "description", "p");
export const PopoverViewport = part("PopoverViewport", "viewport");
export const PopoverSeparator = part("PopoverSeparator", "separator", "div", {
  staticAttrs: { role: "separator", "aria-orientation": "horizontal" },
});
export const PopoverAnchor = rekaPart("RaftPopoverAnchor", RekaPopoverAnchor, "popover-anchor");
