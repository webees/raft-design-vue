import type { HTMLAttributes } from "vue";

import { ownerWindow } from "../../lib/owner-window";

type DataAttributes = Record<`data-${string}`, unknown>;

/** What asked for the stack to change: the head's Back, or Escape. */
export type PanelStackChangeReason = "back" | "escape";

export type PanelStackChangeDetails = {
  reason: PanelStackChangeReason;
};

export type PanelStackProps = HTMLAttributes &
  DataAttributes & {
    stack: readonly string[];
    onStackChange: (stack: string[], details: PanelStackChangeDetails) => void;
    className?: string;
  };

export type PanelStackPageProps = HTMLAttributes &
  DataAttributes & {
    value?: string;
    className?: string;
  };

export type PanelStackBackProps = HTMLAttributes &
  DataAttributes & {
    className?: string;
    disabled?: boolean;
    activateOnTouchEnd?: boolean;
    as?: string;
    asChild?: boolean;
  };

export const PAGE = '[data-slot="panel-stack-page"]';
export const BACK = "[data-panel-stack-back]";
/** How long a second Back or Escape waits for the first one's stack. */
export const PENDING_POP_MS = 300;
const HEADING = '[data-slot="panel-title"], h1, h2, h3, h4, h5, h6';
export const OPENER =
  'button, a[href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"]), [role="button"], [role="link"], [role="menuitem"], [role="option"], [role="tab"]';

export function pageKey(depth: number, value: string | undefined) {
  return depth === 0 ? "root" : `${depth}:${value}`;
}

export function commonDepth(a: readonly string[], b: readonly string[]) {
  let depth = 0;
  while (depth < a.length && depth < b.length && a[depth] === b[depth]) depth += 1;
  return depth;
}

export function sameStack(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && commonDepth(a, b) === a.length;
}

export function prefersReducedMotion(node: Node | null) {
  const win = ownerWindow(node);
  if (typeof win.matchMedia !== "function") return true;
  return win.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function focusHeading(page: HTMLElement) {
  const heading = page.querySelector<HTMLElement>(HEADING);
  const target = heading ?? page;
  if (!target.hasAttribute("tabindex") && !target.matches(OPENER)) {
    target.setAttribute("tabindex", "-1");
    target.setAttribute("data-panel-stack-heading", "");
  }
  target.focus({ preventScroll: true });
}

/**
 * The stack as one URL value, for an app that keeps it in a search param or
 * a path: `["skills", "skill:review"]` → `"skills/skill%3Areview"`.
 */
export function formatPanelStack(stack: readonly string[]): string {
  return stack.map((value) => encodeURIComponent(value)).join("/");
}

/** The stack back from `formatPanelStack`'s value; `[]` for none. */
export function parsePanelStack(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split("/")
    .filter(Boolean)
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    });
}
