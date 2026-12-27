import { recipePartFactory } from "../../lib/slot-part";
import { originBand } from "./origin-band.recipe";

const part = recipePartFactory(originBand);

export const OriginBand = part("OriginBand", "root", "div");
export const OriginBandSource = part("OriginBandSource", "source", "span");
export const OriginBandName = part("OriginBandName", "name", "span");
export const OriginBandRelation = part("OriginBandRelation", "relation", "span");
