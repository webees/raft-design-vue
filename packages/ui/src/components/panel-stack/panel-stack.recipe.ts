import { tv } from "../../lib/tv";
import { onSheetSurface } from "../panel/panel.variants";

/**
 * How long a page takes to slide in or out, with `ease-slide`: within the
 * 220ms to 380ms of a slide (motion.md, Usage).
 */
export const PANEL_STACK_SLIDE_MS = 300;

/**
 * The pages share one grid cell, the later one over the earlier, so a pushed
 * page covers its parent and its parent keeps its layout and its scroll
 * position under it.
 */
export const panelStack = tv({
  slots: {
    root: ["relative grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)]", "overflow-hidden"],
    page: [
      "col-start-1 row-start-1 isolate flex min-h-0 min-w-0 flex-col",
      "bg-layer-canvas",
      ...onSheetSurface,
      "transition-[translate] duration-300 ease-slide motion-reduce:transition-none",
      "data-enter:starting:translate-x-full rtl:data-enter:starting:-translate-x-full",
      "data-below:invisible data-below:transition-[translate,visibility] motion-reduce:data-below:transition-none",
      "data-exiting:pointer-events-none data-exiting:translate-x-full rtl:data-exiting:-translate-x-full",
      "[&_[data-panel-stack-heading]:focus]:outline-none",
    ],
  },
});
