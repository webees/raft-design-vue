import { createSlotComponent } from "../../lib/create-slot-component";
import { recipePart } from "../../lib/slot-part";
import { table, type TableAlign } from "./table.variants";

const part = (
  name: string,
  tag: string,
  dataSlot: string,
  slot: "root" | "body" | "caption" | "colgroup" | "column" | "header" | "row",
) => recipePart(`Raft${name}`, tag, dataSlot, (className) => table()[slot]({ className }));

export const Table = part("Table", "table", "table", "root");
export const TableBody = part("TableBody", "tbody", "table-body", "body");
export const TableCaption = part("TableCaption", "caption", "table-caption", "caption");
export const TableCell = createSlotComponent<undefined, { align?: TableAlign }>({
  name: "RaftTableCell",
  tag: "td",
  dataSlot: "table-cell",
  as: false,
  props: { align: { type: String as () => TableAlign, default: "left" } },
  classes: (className, _, props) => table({ align: props.align }).cell({ className }),
});
export const TableColumn = part("TableColumn", "col", "table-column", "column");
export const TableColgroup = part("TableColgroup", "colgroup", "table-colgroup", "colgroup");
export const TableHeader = part("TableHeader", "thead", "table-header", "header");
export const TableRow = part("TableRow", "tr", "table-row", "row");
