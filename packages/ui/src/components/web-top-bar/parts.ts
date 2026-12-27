import { recipePartFactory } from "../../lib/slot-part";
import { webTopBar } from "./web-top-bar.variants";

const part = recipePartFactory(webTopBar);

export const WebTopBarRoot = part("WebTopBarRoot", "root");
export const WebTopBarStart = part("WebTopBarStart", "start");
export const WebTopBarCenter = part("WebTopBarCenter", "center");
export const WebTopBarEnd = part("WebTopBarEnd", "end");
