import { fixedPartFactory } from "../../lib/slot-part";
import { kbdButton } from "./kbd-button.variants";

const part = fixedPartFactory(kbdButton);

export const KbdButtonPlaceholder = part("KbdButtonPlaceholder", "placeholder", "span");
