import { AccordionContent, AccordionItem } from "reka-ui";

import { rekaPart } from "../../lib/slot-part";
import { listRow } from "./list-row.variants";

const styles = listRow();

export const ListRowAccordionItem = rekaPart(
  "RaftListRowAccordionItem",
  AccordionItem,
  "list-row-accordion-item",
  (className) => styles.accordionItem({ className }),
);

export const ListRowAccordionPanel = rekaPart(
  "RaftListRowAccordionPanel",
  AccordionContent,
  "list-row-accordion-panel",
  (className) => styles.accordionPanel({ className }),
);
