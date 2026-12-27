import { recipePartFactory } from "../../lib/slot-part";
import { createSlotComponent } from "../../lib/create-slot-component";
import { composerSuggestionList } from "./composer-suggestion.recipe";
import type { PropType } from "vue";

const part = recipePartFactory(composerSuggestionList);

export const ComposerSuggestionGroupLabel = part("ComposerSuggestionGroupLabel", "groupLabel");
export const ComposerSuggestionOption = part("ComposerSuggestionOption", "item", "div", {
  rootProps: () => ({ role: "option" }),
});
export const ComposerSuggestionContent = part("ComposerSuggestionContent", "content");
export const ComposerSuggestionTitle = part("ComposerSuggestionTitle", "title", "span");
export const ComposerSuggestionAside = part("ComposerSuggestionAside", "aside", "span");
export const ComposerSuggestionMeta = createSlotComponent<unknown, { variant?: "text" | "code" }>({
  name: "ComposerSuggestionMeta",
  tag: "span",
  dataSlot: "composer-suggestion-meta",
  props: {
    variant: {
      type: String as PropType<"text" | "code">,
      default: "text",
    },
  },
  classes: (className, _context, props) =>
    composerSuggestionList({ metaVariant: props.variant }).meta({ class: className }),
});
