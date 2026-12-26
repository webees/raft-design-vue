import { CollapsibleTrigger } from "reka-ui";
import { createTriggerPart } from "../../lib/create-trigger-part";
import { taskListSection } from "./task-list.variants";

export const TaskSectionTrigger = createTriggerPart({
  name: "RaftTaskSectionTrigger",
  component: CollapsibleTrigger,
  dataSlot: "task-section-trigger",
  classes: (className) => taskListSection().trigger({ className }),
});
