import type { CSSProperties, HTMLAttributes } from "vue";

import type { LocatedRequest } from "../../lib/located";
import { tabLabel } from "../tab-bar/tab-bar-context";

/** Where a tab's title and icon come from: an App, a web page, the app's own object. */
export type TabSource = "app" | "site" | "object";

export type TabMessages = {
  /** Added to a pinned tab's name. */
  pinned: string;
  /** Added to the name of a tab with a count of new things. */
  unread: (count: number) => string;
  /** Added to the name of a tab with an uncountable new thing (a new version). */
  unreadDot: string;
  /** Added to the name of a tab whose page waits to sign in. */
  waitingSignIn: string;
  /** The × button's name. */
  close: (name: string) => string;
  /** The menu's name. */
  menu: (name: string) => string;
  /** The badge before an http site's domain. */
  notSecure: string;
};

export const DEFAULT_TAB_MESSAGES: TabMessages = {
  pinned: "pinned",
  unread: (count) => `${count} new`,
  unreadDot: "new",
  waitingSignIn: "waiting to sign in",
  close: (name) => `Close ${name}`,
  menu: (name) => `Tab menu: ${name}`,
  notSecure: "Not secure",
};

export type TabNameParts = {
  title: string;
  prefix?: string;
  pageTitle?: string;
  source: TabSource;
  pinned?: boolean;
  unread?: number;
  unreadDot?: boolean;
  waitingSignIn?: boolean;
};

/** The name a tab is read by and shows in its tooltip. */
export function tabAccessibleName(parts: TabNameParts, messages?: Partial<TabMessages>) {
  const m = { ...DEFAULT_TAB_MESSAGES, ...messages };
  const name = tabLabel(parts);
  const states: string[] = [];
  if (parts.pinned) states.push(m.pinned);
  if (parts.unread) states.push(m.unread(parts.unread));
  else if (parts.unreadDot) states.push(m.unreadDot);
  if (parts.waitingSignIn) states.push(m.waitingSignIn);
  return [name, ...states].join(", ");
}

/** A task reference split for a narrow tab: the place (gives way first) and the number (always stays). */
export function splitTabReference(prefix: string): [place: string, number: string] {
  const at = prefix.lastIndexOf(":#");
  return at > 0 ? [prefix.slice(0, at + 1), prefix.slice(at + 1)] : ["", prefix];
}

export interface TabOwnProps {
  /** The tab's value in its `Tabs`. It is in front when it is its TabBar's `value`. */
  value: string;
  source: TabSource;
  icon?: unknown;
  title: string;
  /** A task's reference (`#launch-week:#25`), before the title. */
  prefix?: string;
  /** A `site` over http: Not secure before its title or domain. */
  insecure?: boolean;
  /** A `site`'s page title: the tab's name; empty while the page has none. */
  pageTitle?: string;
  /** Pinned: its icon only, centred, no ×. */
  pinned?: boolean;
  unread?: number;
  unreadDot?: boolean;
  waitingSignIn?: boolean;
  /** The tab a drag came from: it stays in place at 40%. */
  dragging?: boolean;
  /** Px the tab slides right while a drop opens a gap before it (`TAB_DROP_GAP`). */
  shift?: number;
  squeezed?: boolean;
  located?: LocatedRequest;
  /** Closes the tab, given its `value`. */
  onClose?: (value: string) => void;
  /** The tab's menu items: `ContextMenu` children. */
  menu?: unknown;
  /** Read once as the menu closes: true when the item chosen moved focus on. */
  menuHandsFocus?: () => boolean;
  messages?: Partial<TabMessages>;
  id?: string;
  ariaControls?: string;
  ariaDescribedBy?: string;
  class?: string;
  style?: string | CSSProperties;
  onTouchStart?: (event: TouchEvent) => void;
  onTouchMove?: (event: TouchEvent) => void;
  onTouchEnd?: (event: TouchEvent) => void;
  onTouchCancel?: (event: TouchEvent) => void;
  onContextMenu?: (event: MouseEvent) => void;
  onMouseDown?: (event: MouseEvent) => void;
  onAuxClick?: (event: MouseEvent) => void;
}

type DataAttributes = Record<`data-${string}`, unknown>;

export type TabProps = Omit<HTMLAttributes, "title"> & DataAttributes & TabOwnProps;
