import { recipePart } from "../../lib/slot-part";
import { quote } from "./quote.recipe";

export const Quote = recipePart("Quote", "blockquote", "quote", (className) =>
  quote({ className }),
);
