import { tv } from "../../lib/tv";

/** A load that ends within this never draws the line, so a fast page doesn't flash. */
export const PAGE_LOADING_LINE_SHOW_AFTER_MS = 200;
/** Where the line rests while the page has reported no progress. */
export const PAGE_LOADING_LINE_START = 8;
/**
 * The furthest the line goes while the page still loads. A web engine often
 * reports 100 before the load has ended, so a full line is kept for the end.
 */
export const PAGE_LOADING_LINE_MAX_WHILE_LOADING = 95;
/** How long the line takes to fill to the end, and then to fade, when the load ends. */
export const PAGE_LOADING_LINE_FINISH_MS = 200;

export const pageLoadingLine = tv({
  slots: {
    root: [
      "pointer-events-none absolute inset-x-0 -bottom-px h-0.5",
      "transition-opacity duration-200 ease-linear motion-reduce:transition-none",
      "data-fading:opacity-0",
    ],
    fill: [
      "block h-full bg-info",
      "transition-[width] duration-200 ease-out motion-reduce:transition-none",
    ],
  },
});
