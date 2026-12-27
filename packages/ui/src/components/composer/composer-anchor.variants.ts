import { tv } from "../../lib/tv";

export const composerAnchor = tv({
  slots: {
    root: [
      "inline-flex h-6 max-w-full min-w-0 items-center gap-1 self-start",
      "mx-0.5 rounded-chip pr-0.5 pl-1.5",
      "font-mono text-mono-meta whitespace-nowrap tabular-nums",
      "bg-info-soft text-info-strong",
      "[&_svg:not([class*='size-'])]:size-3.5 [&_svg]:shrink-0",
    ],
    remove: [
      "grid size-5 shrink-0 place-items-center rounded-chip outline-none",
      "text-info-strong hover:bg-fill-medium active:bg-fill-strong",
      "focus-visible:shadow-focus",
      "after:absolute after:-inset-1.5 after:content-[''] relative pointer-coarse:after:-inset-3",
      "[&_svg:not([class*='size-'])]:size-3",
    ],
  },
});
