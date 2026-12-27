import { chipRemoveBase } from "../../lib/chip-remove";
import { tv } from "../../lib/tv";

export const tagFilter = tv({
  slots: {
    root: [
      "relative inline-flex min-w-0 max-w-80 shrink-0 items-center",
      "data-has-value:h-control-small data-has-value:gap-1 data-has-value:rounded-control data-has-value:bg-info-soft data-has-value:pe-1",
      "data-wrap:data-has-value:h-auto data-wrap:data-has-value:min-h-control-small data-wrap:data-has-value:flex-wrap data-wrap:data-has-value:py-1",
    ],
    trigger: [
      "in-data-has-value:min-w-0 in-data-has-value:shrink-[0.00001] in-data-has-value:bg-transparent in-data-has-value:text-foreground in-data-has-value:inset-ring-0",
      "in-data-has-value:isolate in-data-has-value:hover:bg-transparent in-data-has-value:active:bg-transparent",
      "in-data-has-value:before:absolute in-data-has-value:before:inset-0.5 in-data-has-value:before:z-below in-data-has-value:before:rounded-[calc(var(--radius-control)-2px)] in-data-has-value:before:content-['']",
      "in-data-has-value:hover:before:bg-fill-medium in-data-has-value:active:before:bg-fill-medium in-data-has-value:data-popup-open:before:bg-fill-medium",
    ],
    more: [
      "shrink-0 cursor-pointer select-none ps-0.5",
      "pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-['']",
    ],
    clear: [
      ...chipRemoveBase,
      "relative size-6 ms-0.5 px-0 [&>svg]:size-3.5",
      "before:absolute before:inset-s-[-1px] before:inset-y-1 before:w-px before:bg-line-seam before:content-['']",
      "pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-['']",
    ],
  },
});
