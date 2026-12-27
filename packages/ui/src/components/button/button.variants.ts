import { tv } from "../../lib/tv";
import type { VariantProps } from "../../lib/tv";
import { controlIconInset } from "../../lib/head-edges";

const sticker = (fill: string) => [
  `border-sticker-ink ${fill} text-sticker-ink ring-[1.5px] ring-sticker-edge`,
  "hover:overlay-sticker-medium active:overlay-sticker-medium",
  "open-popup:overlay-sticker-medium",
];

const outline = (ink: string) => [
  `border-line-strong bg-layer-card ${ink}`,
  "hover:overlay-medium active:overlay-medium",
  "open-popup:overlay-medium",
];

const textMd = [
  "h-control-small gap-2 rounded-control px-3 py-0 text-control",
  "has-data-[icon=inline-start]:pl-2.5 has-data-[icon=inline-end]:pr-2.5",
  "[&_svg:not([class*='size-'])]:size-4 [&_[data-icon]:not(svg):not([class*='size-'])]:size-4",
  "after:absolute after:inset-x-0 after:-inset-y-[calc(--spacing(1.5)+1.5px)]",
  "md:pointer-fine:after:-inset-y-[calc(var(--control-hit-inset)+1.5px)]",
];

const textCompact = [
  "h-control-compact gap-1.5 rounded-(--control-radius-compact) px-2 py-0 text-caption",
  "[&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]:not(svg):not([class*='size-'])]:size-3.5",
  "after:absolute after:inset-x-0 after:-inset-y-[calc(11px+1.5px)]",
  "md:pointer-fine:after:-inset-y-[calc(var(--control-hit-inset)+1.5px)]",
];

const iconSm = [
  "size-row-action rounded-chip p-0 [&_svg:not([class*='size-'])]:size-4",
  "after:absolute after:-inset-[calc((var(--control-height)+2*var(--control-hit-inset)-var(--row-action-size))/2+1.5px)]",
];

const iconMd = [
  "size-control-small rounded-control p-0 [&_svg:not([class*='size-'])]:size-[18px]",
  "after:absolute after:-inset-[calc(--spacing(1.5)+1.5px)]",
  "md:pointer-fine:after:-inset-[calc(var(--control-hit-inset)+1.5px)]",
];

export const buttonVariants = tv({
  slots: {
    root: [
      "relative inline-flex shrink-0 items-center justify-center",
      "whitespace-nowrap select-none",
      "rounded-none border-[1.5px] font-sans font-bold shadow-none",
      "outline-[1px] outline-offset-2 outline-transparent focus-visible:outline-transparent",
      "focus-visible:shadow-focus",
      "data-[loading=true]:cursor-wait data-[loading=true]:opacity-100",
      "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
      "disabled:pointer-events-none aria-disabled:cursor-not-allowed",
      "disabled:transform-none aria-disabled:transform-none",
      "aria-disabled:hover:translate-none",
      "aria-disabled:active:translate-none aria-disabled:active:scale-none",
      "disabled:opacity-100 aria-disabled:opacity-100",
      "disabled:border-line-hairline disabled:bg-fill-muted disabled:bg-none disabled:text-foreground-disabled disabled:ring-0",
      "aria-disabled:not-data-[loading=true]:border-line-hairline aria-disabled:not-data-[loading=true]:bg-fill-muted aria-disabled:not-data-[loading=true]:bg-none aria-disabled:not-data-[loading=true]:text-foreground-disabled aria-disabled:not-data-[loading=true]:ring-0",
      "data-[loading=true]:bg-none",
    ],
    content:
      "relative z-raised inline-flex min-w-0 max-w-full items-center justify-center gap-[inherit] data-[loading=true]:invisible",
    loadingIndicator:
      "pointer-events-none absolute inset-0 z-raised flex items-center justify-center",
  },
  variants: {
    variant: {
      primary: { root: sticker("bg-attention-400") },
      accent: { root: sticker("bg-attention-400") },
      warning: { root: sticker("bg-warning") },
      danger: { root: sticker("bg-danger") },
      default: { root: outline("text-foreground") },
      outline: { root: outline("text-foreground") },
      information: { root: outline("text-foreground") },
      muted: { root: outline("text-foreground") },
      success: { root: outline("text-foreground") },
      "danger-secondary": { root: outline("text-danger-strong") },
      "danger-outline": { root: outline("text-danger-strong") },
      ghost: {
        root: [
          "border-transparent bg-transparent text-foreground",
          "hover:bg-fill-medium active:bg-fill-medium",
          "open-popup:bg-fill-medium",
        ],
      },
      "on-frame": {
        root: [
          "border-transparent bg-transparent text-foreground-on-frame",
          "hover:bg-fill-frame-medium active:bg-fill-frame-medium",
          "open-popup:bg-fill-frame-medium",
          "[&_svg[stroke=currentColor]]:stroke-current",
          "disabled:border-transparent disabled:bg-transparent",
          "aria-disabled:not-data-[loading=true]:border-transparent aria-disabled:not-data-[loading=true]:bg-transparent",
        ],
      },
    },
    size: {
      xs: { root: textMd },
      sm: { root: textMd },
      md: { root: textMd },
      compact: { root: textCompact },
      lg: {
        root: [
          "h-control gap-2 rounded-(--control-radius) px-4 py-0 text-subhead",
          "has-data-[icon=inline-start]:pl-3.5 has-data-[icon=inline-end]:pr-3.5",
          "[&_svg:not([class*='size-'])]:size-[18px] [&_[data-icon]:not(svg):not([class*='size-'])]:size-[18px]",
          "after:absolute after:inset-x-0 after:-inset-y-[calc(var(--spacing-control-hit)+1.5px)]",
        ],
      },
      xl: {
        root: [
          "h-control-cta gap-2 rounded-control px-5 py-0 text-body",
          "[&_svg:not([class*='size-'])]:size-[18px] [&_[data-icon]:not(svg):not([class*='size-'])]:size-[18px]",
        ],
      },
      "icon-xs": { root: iconMd },
      "icon-sm": { root: iconSm },
      "icon-md": { root: iconMd },
      "icon-lg": {
        root: [
          "size-control rounded-(--control-radius) p-0 [&_svg:not([class*='size-'])]:size-control-icon",
          "after:absolute after:-inset-[calc(var(--spacing-control-hit)+1.5px)]",
        ],
      },
    },
  },
  defaultVariants: {
    variant: "default",
    size: "md",
  },
  compoundVariants: [
    {
      variant: "ghost",
      size: ["xs", "sm", "md", "lg", "xl"],
      class: {
        root: [
          "in-data-stacked:border-line-strong in-data-stacked:bg-layer-card",
          "in-data-stacked:hover:bg-layer-card in-data-stacked:active:bg-layer-card",
          "in-data-stacked:hover:overlay-medium in-data-stacked:active:overlay-medium",
        ],
      },
    },
    {
      variant: "ghost",
      size: ["xs", "sm", "md"],
      class: {
        root: "[--label-inset:--spacing(3)] has-data-[icon=inline-start]:[--label-inset:--spacing(2.5)]",
      },
    },
    {
      variant: "ghost",
      size: ["icon-xs", "icon-sm", "icon-md", "icon-lg"],
      class: {
        root: [
          "disabled:border-transparent disabled:bg-transparent",
          "aria-disabled:not-data-[loading=true]:border-transparent aria-disabled:not-data-[loading=true]:bg-transparent",
        ],
      },
    },
    {
      variant: ["ghost", "on-frame"],
      size: "icon-lg",
      class: {
        root: [controlIconInset],
      },
    },
    {
      variant: "ghost",
      size: "icon-sm",
      class: { root: "[--icon-inset:calc((var(--row-action-size)-16px)/2)]" },
    },
    {
      variant: "ghost",
      size: ["icon-xs", "icon-md"],
      class: {
        root: "[--icon-inset:calc((var(--control-height-small)-18px)/2)]",
      },
    },
    {
      variant: "on-frame",
      size: ["xs", "sm", "md"],
      class: {
        root: "h-(--frame-item-height) px-2.5 text-subhead after:-inset-y-[calc((44px-var(--frame-item-height))/2+1.5px)]",
      },
    },
    {
      variant: "on-frame",
      size: ["icon-xs", "icon-md"],
      class: {
        root: [
          "size-(--frame-item-height) after:-inset-[calc((44px-var(--frame-item-height))/2+1.5px)] [&_svg:not([class*='size-'])]:size-5",
          "[--icon-inset:calc((var(--frame-item-height)-20px)/2)]",
        ],
      },
    },
  ],
});

export type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;
export type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>;

export const FRAMELESS_VARIANTS = new Set<ButtonVariant>(["ghost", "on-frame"]);
export const ICON_SIZES = new Set<ButtonSize>(["icon-xs", "icon-sm", "icon-md", "icon-lg"]);
