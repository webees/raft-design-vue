import { createSlotComponent } from "../../lib/create-slot-component";
import { fixedPartFactory } from "../../lib/slot-part";
import { listRow } from "./list-row.variants";

const part = fixedPartFactory(listRow);

export const ListRowBody = part("ListRowBody", "body", "span");
export const ListRowBottom = part("ListRowBottom", "line", "span");
export const ListRowDescription = createSlotComponent<undefined, { wrap?: boolean }>({
  name: "RaftListRowDescription",
  tag: "span",
  dataSlot: "list-row-description",
  as: false,
  props: { wrap: { type: Boolean, default: false } },
  classes: (className, _context, props) =>
    listRow({ wrap: Boolean(props.wrap) }).description({ class: className }),
});
export const ListRowGroup = part("ListRowGroup", "group", "div");
export const ListRowGroupHeading = part("ListRowGroupHeading", "groupHeading", "h3");
export const ListRowIcon = part("ListRowIcon", "icon", "span", {
  rootProps: (_, attrs) => ({
    "aria-hidden": attrs["aria-hidden"] ?? "true",
  }),
});
export const ListRowMeta = part("ListRowMeta", "meta", "span");
export const ListRowSubtitle = part("ListRowSubtitle", "subtitle", "span");
export const ListRowTitle = part("ListRowTitle", "title", "span");
export const ListRowTop = part("ListRowTop", "line", "span");
export const ListRowValue = part("ListRowValue", "value", "span");
