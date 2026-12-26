import { recipePartFactory } from "../../lib/slot-part";
import { videoControls } from "./video-controls.recipe";

const part = recipePartFactory(videoControls);

export const VideoControlsRow = part("VideoControlsRow", "row", "div");

export const VideoControlsSpacer = part("VideoControlsSpacer", "spacer", "div", {
  rootProps: () => ({ "aria-hidden": "true" }),
});
