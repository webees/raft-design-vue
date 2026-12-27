import { createSlotComponent } from "../../lib/create-slot-component";
import { recipePartFactory } from "../../lib/slot-part";
import { provideCodeBlockContext, type CodeBlockContextValue } from "./code-block-context";
import { codeBlock } from "./code-block.variants";

const part = recipePartFactory(codeBlock);

export const CodeBlock = createSlotComponent<
  CodeBlockContextValue,
  { defaultWrap?: boolean; wrap?: boolean; onWrapChange?: (wrap: boolean) => void }
>({
  name: "RaftCodeBlock",
  tag: "div",
  dataSlot: "code-block",
  as: false,
  props: {
    defaultWrap: { type: Boolean, default: false },
    wrap: { type: Boolean, default: undefined },
    onWrapChange: {
      type: Function as unknown as () => (wrap: boolean) => void,
      default: undefined,
    },
  },
  context: provideCodeBlockContext,
  classes: (className) => codeBlock().root({ className }),
});
export const CodeBlockActions = part("CodeBlockActions", "actions");
export const CodeBlockHeader = part("CodeBlockHeader", "header");
export const CodeBlockTitle = part("CodeBlockTitle", "title");
export const CodeBlockAction = part("CodeBlockAction", "action", "button", {
  defaultType: "button",
});
