import { tv } from "../../lib/tv";
import type { VariantProps } from "../../lib/tv";

const headingColorVariants = {
  default: ["text-foreground"],
  primary: ["text-brand-strong"],
  information: ["text-info-strong"],
  note: ["text-foreground-hint"],
  accent: ["text-attention-strong"],
  success: ["text-success-strong"],
  warning: ["text-warning-strong"],
  danger: ["text-danger-strong"],
};
const textColorVariants = { ...headingColorVariants, muted: ["text-foreground-muted"] };
export type TextTone = keyof typeof textColorVariants;

export const headingVariants = tv({
  base: ["m-0 font-heading font-medium text-foreground"],
  variants: {
    level: {
      1: ["text-[56px]/16 tracking-[-0.01em]"],
      2: ["text-5xl/14 tracking-[-0.01em]"],
      3: ["text-[40px]/12 tracking-[-0.01em]"],
      4: ["text-[32px]/10 tracking-[-0.005em]"],
      5: ["text-2xl/8"],
      6: ["text-xl/7"],
    },
    variant: headingColorVariants,
  },
  defaultVariants: { level: 1 },
});

export const sansVariants = tv({
  base: ["m-0 font-sans font-normal"],
  variants: {
    size: {
      large: ["text-lg/7 text-foreground"],
      body: ["text-base/6 text-foreground"],
      small: ["text-sm/5 text-foreground"],
      caption: ["text-xs/4 text-foreground"],
      group: ["text-footnote font-bold text-foreground-hint"],
    },
    variant: textColorVariants,
  },
  defaultVariants: { size: "body" },
});

export const monoVariants = tv({
  base: ["m-0 font-mono font-normal"],
  variants: {
    size: {
      code: ["text-sm/5 text-foreground"],
      meta: ["text-xs/4 text-foreground-hint"],
      tabular: ["text-sm/5 tabular-nums text-foreground"],
    },
    variant: textColorVariants,
  },
  defaultVariants: { size: "code" },
});

export type HeadingLevel = NonNullable<VariantProps<typeof headingVariants>["level"]>;
export type TextVariant = NonNullable<VariantProps<typeof sansVariants>["variant"]>;
export type TextHeadingVariant = Exclude<TextVariant, "muted">;
export type TextSansSize = NonNullable<VariantProps<typeof sansVariants>["size"]>;
export type TextMonoSize = NonNullable<VariantProps<typeof monoVariants>["size"]>;
