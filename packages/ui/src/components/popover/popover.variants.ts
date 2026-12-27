import { tv } from "../../lib/tv";
import type { VariantProps } from "../../lib/tv";
import { popupArrowClasses } from "../../lib/popup-arrow";
import { messageCard } from "../message-embed/message-embed.variants";

export const popover = tv({
  slots: {
    trigger: ["select-none"],
    positioner: [
      "isolate z-popup outline-none",
      "data-anchor-hidden:invisible data-anchor-hidden:pointer-events-none",
    ],
    content: [
      "flex max-h-(--available-height) min-w-[220px] flex-col overflow-hidden",
      "has-data-[slot=popover-body]:max-h-popup-list",
      "outline-none",
      "rounded-container bg-layer-popover text-foreground",
      "shadow-float ring-1 ring-line-seam",
    ],
    header: [
      "flex shrink-0 items-center justify-between px-3",
      "min-h-11 gap-2 py-1.5 pr-1.5 pl-4",
    ],
    bodyScroll: ["min-h-0"],
    body: ["flex min-w-0 flex-col gap-1.5", "px-4 pt-4 pb-3 [:last-child>&]:pb-4"],
    actions: ["flex shrink-0 flex-wrap items-center justify-end gap-2", "px-4 pb-3 last:pb-4"],
    separator: ["shrink-0 border-t", "border-line-hairline"],
    title: ["m-0", "font-sans text-headline font-bold text-foreground"],
    description: ["m-0", "font-sans text-footnote text-foreground-muted"],
    close: [
      "inline-flex items-center justify-center",
      "outline-none",
      "h-8 min-w-8 rounded-chip px-1.5",
      "font-sans text-footnote font-bold text-foreground",
      "hover:bg-fill-medium active:bg-fill-medium",
      "focus-visible:shadow-focus",
      "[&_svg]:size-4.5",
    ],
    arrow: popupArrowClasses,
    backdrop: ["fixed inset-0", "bg-transparent"],
    viewport: ["block"],
  },
  variants: {
    size: {
      default: {},
      item: { content: messageCard().popover() },
    },
  },
  defaultVariants: {
    size: "default",
  },
});

export type PopoverSize = NonNullable<VariantProps<typeof popover>["size"]>;
