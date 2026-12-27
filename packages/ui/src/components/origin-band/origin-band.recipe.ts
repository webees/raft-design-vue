import { tv } from "../../lib/tv";

export const originBand = tv({
  slots: {
    root: [
      "flex h-7 items-center gap-1.5 px-4",
      "bg-info-soft",
      "font-sans text-caption font-medium text-foreground",
    ],
    source: ["flex min-w-0 flex-1 items-center gap-1.5"],
    name: ["min-w-0 truncate"],
    relation: ["shrink-0 text-foreground-muted"],
  },
});
