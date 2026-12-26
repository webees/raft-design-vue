import { createSlotComponent } from "../../lib/create-slot-component";
import { kebabCase } from "../../lib/slot-part";
import { useCardVariant } from "./card-context";
import { cardVariants } from "./card.variants";

type CardSlot =
  | "header"
  | "title"
  | "leading"
  | "description"
  | "subtitle"
  | "trailing"
  | "content"
  | "footer";

const part = (name: string, slot: CardSlot, helper?: boolean) =>
  createSlotComponent({
    name: `Raft${name}`,
    tag: "div",
    dataSlot: kebabCase(name),
    asChild: true,
    context: useCardVariant,
    helperText: helper ? name : undefined,
    classes: (className, variant) => cardVariants({ variant: variant.value })[slot]({ className }),
  });

export const CardHeader = part("CardHeader", "header");
export const CardTitle = part("CardTitle", "title");
export const CardLeading = part("CardLeading", "leading");
export const CardDescription = part("CardDescription", "description", true);
export const CardSubtitle = part("CardSubtitle", "subtitle");
export const CardTrailing = part("CardTrailing", "trailing");
export const CardContent = part("CardContent", "content");
export const CardFooter = part("CardFooter", "footer", true);
