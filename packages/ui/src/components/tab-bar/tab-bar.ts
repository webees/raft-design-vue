import { Fragment, isVNode, type HTMLAttributes, type VNodeChild } from "vue";

import { tabLabel, type TabBarDensity, type TabBarItem } from "./tab-bar-context";

/** How far inside a tab's left edge a drop opens a gap: the drop line sits at the tab's start plus half this. */
export const TAB_DROP_GAP = 28;

export type TabBarMessages = {
  allTabs: string;
  allTabsName: (details: { count: number; hiddenNew: boolean }) => string;
  allTabsTooltip: (details: { hiddenNew: boolean }) => unknown;
  allTabsHeading: (count: number) => string;
  unread: (count: number) => string;
  unreadDot: string;
  newTab: string;
  newTabTooltip: unknown;
  maximize: string;
  maximizeTooltip: unknown;
  restore: string;
  restoreTooltip: unknown;
};

export const DEFAULT_TAB_BAR_MESSAGES: TabBarMessages = {
  allTabs: "All tabs",
  allTabsName: ({ count, hiddenNew }) =>
    `All tabs (${count})${hiddenNew ? ", new in hidden tabs" : ""}`,
  allTabsTooltip: ({ hiddenNew }) => (hiddenNew ? "All tabs: new in hidden tabs" : "All tabs"),
  allTabsHeading: (count) => `${count} tabs in this pane`,
  unread: (count) => `${count} new`,
  unreadDot: "new",
  newTab: "New tab",
  newTabTooltip: "New tab",
  maximize: "Maximize",
  maximizeTooltip: "Maximize",
  restore: "Restore",
  restoreTooltip: "Restore",
};

export interface TabBarOwnProps {
  /** The tab list's accessible name: the pane's name, or "Tabs". */
  label: string;
  /** The front tab's value: the `Tab` with this value is in front. */
  value: string;
  onValueChange: (value: string) => void;
  /** A tab is dropped into the bar before the tab at this index; `null` for no drop here. */
  insertAt?: number | null;
  /** The same for the merged tabs: `insertAt` wins if both are given. */
  mergedInsertAt?: number | null;
  /** The + button: a new tab. Without it there is no +. */
  onNewTab?: () => void;
  maximized?: boolean;
  /** The Maximize button, and Restore while maximized. Without it neither shows. */
  onToggleMaximize?: () => void;
  /** A double click on the bar's empty part: maximize or restore. */
  onEmptyDoubleClick?: () => void;
  density?: TabBarDensity;
  messages?: Partial<TabBarMessages>;
  class?: string;
}

type DataAttributes = Record<`data-${string}`, unknown>;

export type TabBarProps = HTMLAttributes & DataAttributes & TabBarOwnProps;

export type TabGroup = "own" | "merged" | "squeezed";

/** All tabs' lines, from the bar's children: every element with a string `value` and `title`, through fragments. */
export function tabItems(
  children: VNodeChild,
  group: TabGroup = "own",
  items: TabBarItem[] = [],
): TabBarItem[] {
  if (Array.isArray(children)) {
    for (const child of children) tabItems(child as VNodeChild, group, items);
    return items;
  }
  if (!isVNode(children)) return items;
  if (children.type === Fragment) {
    tabItems(children.children as VNodeChild, group, items);
    return items;
  }
  const props = (children.props ?? {}) as Record<string, unknown>;
  if (typeof props.value === "string" && typeof props.title === "string") {
    items.push({
      value: props.value,
      label: tabLabel({
        title: props.title,
        prefix: typeof props.prefix === "string" ? props.prefix : "",
        source: props.source,
        pageTitle: props.pageTitle,
      }),
      icon: props.icon,
      unread: props.unread as number | undefined,
      unreadDot: props.unreadDot as boolean | undefined,
      merged: group === "merged",
      squeezed: group === "squeezed",
    });
  }
  return items;
}

/** All tabs' lines in the bar's order: the children's props first, then the registry for wrapped tabs. */
export function listedTabs(
  fromChildren: TabBarItem[],
  registry: Map<string, TabBarItem>,
  order: string[],
) {
  if (!order.length) return fromChildren;
  const known = new Map(fromChildren.map((item) => [item.value, item]));
  const listed: TabBarItem[] = [];
  for (const value of order) {
    const item = known.get(value) ?? registry.get(value);
    if (item && !listed.includes(item)) listed.push(item);
    known.delete(value);
  }
  return [...listed, ...known.values()];
}
