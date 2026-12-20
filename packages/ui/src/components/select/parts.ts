import {
  SelectArrow as RekaSelectArrow,
  SelectGroup as RekaSelectGroup,
  SelectLabel as RekaSelectLabel,
  SelectSeparator as RekaSelectSeparator,
} from "reka-ui";

import { fixedPartFactory, rekaPart } from "../../lib/slot-part";
import { select } from "./select.variants";

const part = fixedPartFactory(select);

export const SelectArrow = rekaPart("RaftSelectArrow", RekaSelectArrow, "select-arrow");
export const SelectEmpty = part("SelectEmpty", "empty");
export const SelectGroupLabel = rekaPart(
  "RaftSelectGroupLabel",
  RekaSelectLabel,
  "select-group-label",
  (className) => select().groupLabel({ className }),
);
export const SelectGroup = rekaPart(
  "RaftSelectGroup",
  RekaSelectGroup,
  "select-group",
  (className) => select().group({ className }),
);
export const SelectItemLeading = part("SelectItemLeading", "itemLeading", "span");
export const SelectLabel = rekaPart(
  "RaftSelectLabel",
  RekaSelectLabel,
  "select-label",
  (className) => select().label({ className }),
);
export const SelectPopup = part("SelectPopup", "content", "div", { dataSlot: "select-content" });
export const SelectSeparator = rekaPart(
  "RaftSelectSeparator",
  RekaSelectSeparator,
  "select-separator",
  (className) => select().separator({ className }),
);
