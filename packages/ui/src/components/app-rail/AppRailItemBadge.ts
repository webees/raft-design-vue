import { recipePartFactory } from "../../lib/slot-part";
import { appRail } from "./app-rail.variants";

export const AppRailItemBadge = recipePartFactory(appRail)("AppRailItemBadge", "itemBadge", "span");
