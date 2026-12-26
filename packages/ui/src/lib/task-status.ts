export const TASK_STATUS_IDS = [
  "backlog",
  "todo",
  "in-progress",
  "in-review",
  "done",
  "closed",
] as const;

export type TaskStatusId = (typeof TASK_STATUS_IDS)[number];
