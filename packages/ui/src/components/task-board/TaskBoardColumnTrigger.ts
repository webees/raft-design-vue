import { CollapsibleTrigger } from "reka-ui";
import { createTriggerPart } from "../../lib/create-trigger-part";
import { taskBoardColumn } from "./task-board.variants";

export const TaskBoardColumnTrigger = createTriggerPart({
  name: "RaftTaskBoardColumnTrigger",
  component: CollapsibleTrigger,
  dataSlot: "task-board-column-trigger",
  classes: (className) => taskBoardColumn().trigger({ className }),
});
