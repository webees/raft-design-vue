import { recipePart } from "../../lib/slot-part";
import { kbd } from "./kbd.recipe";

export const KbdGroup = recipePart("RaftKbdGroup", "span", "kbd-group", (className) =>
  kbd().group({ className }),
);
