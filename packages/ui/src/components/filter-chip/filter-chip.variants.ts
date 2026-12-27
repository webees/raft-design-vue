import { tv } from "../../lib/tv";
import { chipRemoveBase } from "../../lib/chip-remove";

export const filterChip = tv({
  slots: {
    root: [
      "inline-flex h-control-small min-w-0 shrink items-center",
      "gap-1.5 rounded-control bg-info-soft pr-1 pl-2.5",
      "font-sans text-control font-semibold text-foreground",
      "[&>svg]:pointer-events-none [&>svg]:shrink-0",
      "[&>svg:not([class*='size-'])]:size-3.5 [&>svg:not([class*='stroke-'])]:stroke-2",
    ],
    label: ["min-w-0 truncate"],
    trigger: [
      "relative isolate inline-flex h-full min-w-0 items-center",
      "-ms-2.5 gap-1.5 rounded-control ps-2.5 pe-0.5",
      "cursor-pointer select-none outline-none",
      "font-sans text-control font-semibold text-foreground",
      "before:absolute before:inset-0.5 before:z-below before:rounded-[calc(var(--radius-control)-2px)] before:content-['']",
      "hover:before:bg-fill-medium active:before:bg-fill-medium aria-expanded:before:bg-fill-medium",
      "focus-visible:keyboard:before:inset-ring-2 focus-visible:keyboard:before:inset-ring-foreground",
      "[&>svg]:pointer-events-none [&>svg]:shrink-0",
      "[&>svg:not([class*='size-'])]:size-3.5 [&>svg:not([class*='stroke-'])]:stroke-2",
      "[&>span]:min-w-0 [&>span]:truncate",
      "pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1.5 pointer-coarse:after:content-['']",
    ],
    remove: [
      ...chipRemoveBase,
      "relative size-6",
      "after:absolute after:content-['']",
      "pointer-coarse:after:-inset-y-2.5 pointer-coarse:after:-left-1.5 pointer-coarse:after:-right-3.5",
    ],
  },
});

export const filterChipRow = tv({
  slots: {
    root: ["flex min-w-0 items-center gap-2"],
    strip: ["min-w-0 flex-1", "mask-fade-x", "-my-0.5"],
    stripContent: ["flex w-max items-center gap-2", "py-0.5", "*:shrink-0 *:max-w-80"],
    end: ["flex shrink-0 items-center"],
  },
});
