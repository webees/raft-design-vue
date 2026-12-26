import { recipePartFactory } from "../../lib/slot-part";
import { composerAnchor } from "./composer-anchor.variants";

const part = recipePartFactory(composerAnchor);

export const ComposerAnchor = part("ComposerAnchor", "root", "div");

export const ComposerAnchorRemove = part("ComposerAnchorRemove", "remove", "button", {
  defaultType: "button",
  rootProps: () => ({
    onMousedown: (event: MouseEvent) => event.preventDefault(),
  }),
});
