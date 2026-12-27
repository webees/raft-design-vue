import { recipePartFactory } from "../../lib/slot-part";
import { cornerTag } from "./corner-tag.recipe";

const part = recipePartFactory(cornerTag);

export const CornerTag = part("CornerTag", "tag", "span");
export const CornerTagSpacer = part("CornerTagSpacer", "spacer", "span", {
  rootProps: () => ({ "aria-hidden": true }),
});
