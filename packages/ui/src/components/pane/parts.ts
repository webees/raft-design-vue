import { recipePart } from "../../lib/slot-part";
import { pane } from "./pane.recipe";

export const PaneBody = recipePart("RaftPaneBody", "div", "pane-body", (className) =>
  pane().body({ className }),
);
