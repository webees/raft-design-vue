import { LIST_POPUP_MAX_HEIGHT } from "../../lib/list-popup";
import { tv } from "../../lib/tv";

export const filterMenu = tv({
  slots: {
    popup: [LIST_POPUP_MAX_HEIGHT, "w-60"],
    valuesPopup: [LIST_POPUP_MAX_HEIGHT, "w-64"],
    pane: ["flex min-h-0 flex-1 flex-col"],
    searchIcon: ["text-foreground-hint"],
    listFrame: ["min-h-0 flex-1"],
    list: ["min-h-0 flex-1 outline-none"],
    rowText: ["min-w-0 flex-1 truncate"],
    rowLead: ["flex shrink-0 items-center text-foreground-muted"],
    chevron: ["shrink-0 text-foreground-hint"],
    check: ["size-3.5 shrink-0 stroke-[1.5]"],
    sheetBack: ["-ms-2"],
    sheetHead: ["flex min-h-8 min-w-0 items-center justify-between gap-2"],
    sheetTitle: ["flex min-h-8 min-w-0 items-center gap-1"],
    sheetTitleText: ["outline-none"],
    sheetBody: ["flex min-h-0 flex-col px-2 pb-2"],
    sheetRows: ["flex flex-col py-1"],
    sheetRow: [
      "flex w-full items-center text-left outline-none",
      "min-h-11 gap-2.5 rounded-chip px-3 py-2",
      "font-sans text-body font-medium text-foreground",
      "active:bg-fill-medium focus-visible:keyboard:inset-ring-2 focus-visible:keyboard:inset-ring-foreground",
      "[&_svg:not([class*='size-'])]:size-4.5 [&_svg]:shrink-0",
    ],
    sheetOption: ["min-h-11"],
    chipIcon: [
      "flex shrink-0 items-center",
      "[&>svg]:pointer-events-none [&>svg]:shrink-0",
      "[&>svg:not([class*='size-'])]:size-3.5 [&>svg:not([class*='stroke-'])]:stroke-2",
    ],
    sheetRowValue: ["min-w-0 max-w-[50%] truncate text-callout font-normal text-foreground-hint"],
  },
});
