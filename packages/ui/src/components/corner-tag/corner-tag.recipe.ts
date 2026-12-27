import { tv } from "../../lib/tv";

export const cornerTag = tv({
  slots: {
    tag: [
      "absolute inset-e-0 top-0 flex h-6 items-center whitespace-nowrap",
      "rounded-es-container ps-2.5 pe-3",
      "bg-fill-medium",
      "font-sans text-caption font-medium text-foreground",
    ],
    spacer: [
      "invisible h-0 shrink-0 overflow-hidden whitespace-nowrap ps-2.5",
      "font-sans text-caption font-medium",
    ],
  },
});
