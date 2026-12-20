import { Label as LabelRoot } from "./parts";
import { LabelAsterisk, LabelOptional, LabelSub } from "./parts";

export const Label = Object.assign(LabelRoot, {
  Asterisk: LabelAsterisk,
  Optional: LabelOptional,
  Sub: LabelSub,
});

export { LabelRoot, LabelAsterisk, LabelSub, LabelOptional };
export { labelVariants } from "./label.variants";
export type { LabelSize } from "./label.variants";
