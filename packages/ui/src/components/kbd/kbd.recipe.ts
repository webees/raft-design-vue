import { tv } from "../../lib/tv";
import type { VariantProps } from "../../lib/tv";

export const kbd = tv({
  slots: {
    root: [
      "pointer-events-none inline-flex w-fit shrink-0 items-center justify-center gap-1",
      "whitespace-nowrap select-none [&_svg]:pointer-events-none",
      "font-mono font-normal",
      "inset-ring inset-ring-line-hairline",
    ],
    group: ["inline-flex items-center gap-1"],
  },
  variants: {
    size: {
      sm: {
        root: [
          "[&_svg:not([class*='size-'])]:size-3",
          "min-w-4 rounded-[3px] px-1",
          "text-mono-meta text-foreground-hint",
          "in-data-[slot=tooltip-content]:text-foreground-on-hud/70",
          "in-data-[slot=tooltip-content]:shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--foreground-on-hud)_70%,transparent)]",
        ],
      },
      md: {
        root: [
          "[&_svg:not([class*='size-'])]:size-3.5",
          "h-6 min-w-6 rounded-sticker px-1.5",
          "text-mono-code text-foreground-muted",
          "bg-fill-muted",
        ],
      },
    },
  },
  defaultVariants: {
    size: "sm",
  },
});

export const kbdShortcut = tv({
  slots: {
    root: ["inline-flex shrink-0 items-center"],
    cap: ["data-[glyph=icon]:px-0"],
    text: ["block leading-none [text-box:trim-both_cap_alphabetic]"],
    icon: ["block shrink-0"],
    label: ["sr-only"],
  },
  variants: {
    size: {
      sm: { cap: ["h-4"] },
      md: {},
    },
  },
  defaultVariants: {
    size: "sm",
  },
});

export type KbdSize = NonNullable<VariantProps<typeof kbd>["size"]>;
