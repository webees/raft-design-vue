import { recipePartFactory } from "../../lib/slot-part";
import { inboxItemRecipe } from "./inbox-item.recipe";

export { InboxItemLine } from "./inbox-item-parts";

export const InboxItemListGroup = recipePartFactory(inboxItemRecipe)(
  "InboxItemListGroup",
  "itemListGroup",
  "div",
);
