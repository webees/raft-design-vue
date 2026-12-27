import { recipePartFactory } from "../../lib/slot-part";
import { appRail } from "./app-rail.variants";

export const AppRailItemLabel = recipePartFactory(appRail)("AppRailItemLabel", "itemLabel", "span");
