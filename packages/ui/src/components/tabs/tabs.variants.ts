import { tv } from "../../lib/tv";
import type { VariantProps } from "../../lib/tv";

const UNDERLINE_ROW = [
  "-mx-2.5 px-2.5 max-w-[calc(100%+20px)]",
  "scroll-px-[calc(var(--fade-edge)+10px)]",
];

export const tabs = tv({
  slots: {
    root: ["w-full"],
    list: [
      "relative isolate flex w-max max-w-full",
      "overscroll-contain whitespace-nowrap",
      "scrollbar-none [&::-webkit-scrollbar]:hidden",
      "mask-fade-x",
    ],
    tab: [
      "relative isolate flex shrink-0 cursor-pointer touch-manipulation select-none [-webkit-touch-callout:none] items-center gap-1.5 whitespace-nowrap outline-none",
      "data-[reorderable=true]:cursor-pointer data-[dragging-source=true]:cursor-grabbing",
      "font-sans text-callout font-semibold text-foreground-muted",
      "after:absolute after:content-['']",
      "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:stroke-2 [&_svg:not([class*='size-'])]:size-4",
      "data-disabled:pointer-events-none data-disabled:text-foreground-disabled",
    ],
    content: ["relative z-raised inline-flex items-center gap-[inherit]"],
    label: [""],
    indicator: ["hidden"],
    panel: ["outline-none"],
  },
  variants: {
    variant: {
      default: {
        list: ["gap-0.5 -m-1 p-1 max-w-[calc(100%+8px)]"],
        tab: [
          "h-control-small justify-center gap-1.5 rounded-control border-[1.5px] border-transparent px-3",
          "after:inset-x-0 after:-inset-y-1.5",
          "hover:bg-fill-medium active:bg-fill-medium",
          "select-none data-active:border-sticker-ink data-active:bg-selected data-active:font-bold data-active:text-sticker-ink data-active:ring-[1.5px] data-active:ring-sticker-edge",
          "focus-visible:z-raised focus-visible:shadow-focus",
          "data-active:active:overlay-sticker-medium",
          "data-disabled:bg-transparent",
        ],
      },
      underline: {
        list: ["gap-5"],
        tab: [
          "h-11 justify-center rounded-none border-0 bg-transparent px-0",
          "after:inset-y-0 after:-inset-x-2.5",
          "before:pointer-events-none before:absolute before:rounded-control before:content-['']",
          "focus-visible:keyboard:before:inset-ring-2 focus-visible:keyboard:before:inset-ring-foreground",
          "hover:text-foreground active:text-foreground",
          "data-active:text-foreground",
        ],
      },
    },
    placement: {
      top: {
        list: [
          "items-center overflow-x-auto overflow-y-hidden",
          "data-[sorting=true]:overflow-x-hidden",
          "scroll-px-(--fade-edge)",
        ],
      },
      bottom: {
        root: "flex flex-col",
        list: [
          "order-last",
          "items-center overflow-x-auto overflow-y-hidden",
          "data-[sorting=true]:overflow-x-hidden",
          "scroll-px-(--fade-edge)",
        ],
      },
      left: {
        root: "flex items-start",
        panel: "min-w-0 flex-1",
        list: [
          "flex-col items-stretch overflow-x-hidden overflow-y-auto",
          "data-[sorting=true]:overflow-y-hidden",
        ],
        tab: ["justify-start"],
      },
      right: {
        root: "flex items-start",
        list: [
          "order-last",
          "flex-col items-stretch overflow-x-hidden overflow-y-auto",
          "data-[sorting=true]:overflow-y-hidden",
        ],
        panel: "min-w-0 flex-1",
        tab: ["justify-start"],
      },
    },
  },
  defaultVariants: {
    variant: "default",
    placement: "top",
  },
  compoundVariants: [
    {
      variant: "default",
      placement: ["top", "bottom"],
      class: { list: "scroll-px-[calc(var(--fade-edge)+4px)]" },
    },
    {
      variant: "underline",
      placement: "top",
      class: {
        list: UNDERLINE_ROW,
        tab: [
          "data-active:shadow-[inset_0_-2px_0_var(--foreground)]",
          "first:after:inset-s-0 last:after:inset-e-0",
          "before:inset-y-1.5 before:-inset-x-2.5",
        ],
      },
    },
    {
      variant: "underline",
      placement: "bottom",
      class: {
        list: UNDERLINE_ROW,
        tab: [
          "data-active:shadow-[inset_0_2px_0_var(--foreground)]",
          "first:after:inset-s-0 last:after:inset-e-0",
          "before:inset-y-1.5 before:-inset-x-2.5",
        ],
      },
    },
    {
      variant: "underline",
      placement: "left",
      class: {
        list: "gap-0 border-r border-line-seam",
        tab: "h-9 px-4 before:inset-0 data-active:shadow-[inset_-2px_0_0_var(--foreground)]",
      },
    },
    {
      variant: "underline",
      placement: "right",
      class: {
        list: "gap-0 border-l border-line-seam",
        tab: "h-9 px-4 before:inset-0 data-active:shadow-[inset_2px_0_0_var(--foreground)]",
      },
    },
  ],
});

export type TabsPlacement = NonNullable<VariantProps<typeof tabs>["placement"]>;
export type TabsVariant = NonNullable<VariantProps<typeof tabs>["variant"]>;
