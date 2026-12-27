import { recipePartFactory } from "../../lib/slot-part";
import { appRail } from "./app-rail.variants";

export const AppRailRoot = recipePartFactory(appRail)("AppRailRoot", "root", "div");
