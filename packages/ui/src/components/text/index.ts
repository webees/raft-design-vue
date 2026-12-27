import { TextHeading, TextMono, TextSans } from "./parts";

export const Text = { Heading: TextHeading, Sans: TextSans, Mono: TextMono };
export { TextHeading, TextSans, TextMono };
export { headingVariants, sansVariants, monoVariants } from "./text.variants";
export type {
  HeadingLevel,
  TextTone,
  TextVariant,
  TextSansSize,
  TextMonoSize,
} from "./text.variants";
