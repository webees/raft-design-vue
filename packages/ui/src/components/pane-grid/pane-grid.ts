import type { VNodeChild } from "vue";

/** A cell clips what it holds: its least size can be under its content's. */
export type PaneGridCell = {
  id: string;
  /** The saved size in px: a column's width, a split pane's height. */
  size: number;
  /** The least size in px: 160 for a column, a tab bar's height for a folded pane. */
  min?: number;
  max?: number;
  /** A folded pane, only its tab bar: fixed at its size, with no handle on either side. */
  fixed?: boolean;
  /** While another cell is maximized, this one stays on screen at its size beside it (else it is hidden). */
  keepWhenMaximized?: boolean;
  content: VNodeChild;
  className?: string;
  /** `data-*` attributes for the cell, for the app's hit-testing. */
  data?: Record<`data-${string}`, string | number | boolean | null | undefined>;
};

/** The words the grid says. The defaults are English; pass your translations. */
export type PaneGridMessages = {
  /** The handles' accessible name. */
  resize: string;
};

export const DEFAULT_PANE_GRID_MESSAGES: PaneGridMessages = { resize: "Resize" };

export type PaneGridProps = {
  /** Columns side by side, or one column split top to bottom (a vertical PaneGrid inside a cell). */
  orientation?: "horizontal" | "vertical";
  cells: PaneGridCell[];
  /** A seam was dragged: each cell's new size in px. Never called for a layout the grid made itself. */
  onResize?: (sizes: Record<string, number>) => void;
  /**
   * Changes when the cells' structure changes (a pane added or folded, the
   * window's width): the grid lays out again from the saved sizes.
   */
  layoutKey: string;
  /**
   * One cell fills the grid; the others are hidden. Maximizing and restoring
   * lay the grid out anew, so the cells' content mounts again: keep what must
   * live on (a page, a draft) outside the grid, as the shell's fixed layer does.
   */
  maximized?: string | null;
  messages?: Partial<PaneGridMessages>;
  className?: string;
};
