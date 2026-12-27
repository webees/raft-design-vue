/**
 * How a TabBar fits its tabs into its room (tab-bar.md, "Width"). Pure: the
 * bar measures, this decides, the bar applies.
 */
const TAB_MAX_WIDTH = 200;
const TAB_MIN_WIDTH = 80;
const TAB_TITLE_MAX_WIDTH = 120;
const TAB_TITLE_MIN_WIDTH = 48;
const TAB_READABLE_WIDTH = 120;
const TAB_TITLE_READABLE_WIDTH = 72;
const TAB_FLOOR = 56;
const TAB_FIT_HYSTERESIS = 6;

export type FitTab = {
  natural: number;
  pinned?: boolean;
  front?: boolean;
  titleOnly?: boolean;
};

export type FitTabsInput = {
  tabs: readonly FitTab[];
  room: number;
  gap: number;
  reserve: number;
  overflowShown: boolean;
  holdOverflow?: boolean;
};

export type FitTabsResult = {
  overflow: boolean;
  widths: (number | null)[];
  hidden: number[];
};

export function tabCap(tab: Pick<FitTab, "titleOnly">) {
  return tab.titleOnly ? TAB_TITLE_MAX_WIDTH : TAB_MAX_WIDTH;
}

function least(tab: FitTab) {
  if (tab.pinned) return tab.natural;
  return Math.min(tab.natural, tab.titleOnly ? TAB_TITLE_MIN_WIDTH : TAB_MIN_WIDTH);
}

function readable(tab: FitTab) {
  if (tab.pinned) return tab.natural;
  return Math.min(tab.natural, tab.titleOnly ? TAB_TITLE_READABLE_WIDTH : TAB_READABLE_WIDTH);
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/**
 * The largest limit L with Σ max(least, min(natural, L)) ≤ room: the water
 * level. `Infinity` when every tab fits at its natural width.
 */
export function waterLevel(natural: readonly number[], least: readonly number[], room: number) {
  if (sum(natural) <= room) return Infinity;
  const widthAt = (level: number) =>
    natural.reduce((total, n, i) => total + Math.max(least[i] ?? 0, Math.min(n, level)), 0);
  let low = 0;
  let high = Math.max(0, ...natural);
  if (widthAt(low) > room) return 0;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (widthAt(mid) <= room) low = mid;
    else high = mid - 1;
  }
  return low;
}

function capsAt(tabs: readonly FitTab[], mins: readonly number[], indexes: number[], room: number) {
  const widths: (number | null)[] = tabs.map(() => null);
  const level = waterLevel(
    indexes.map((i) => tabs[i]!.natural),
    indexes.map((i) => mins[i]!),
    room,
  );
  if (level === Infinity) return widths;
  for (const i of indexes) {
    if (tabs[i]!.pinned) continue;
    widths[i] = Math.max(mins[i]!, Math.min(tabs[i]!.natural, level));
  }
  return widths;
}

export function fitTabs({
  tabs,
  room,
  gap,
  reserve,
  overflowShown,
  holdOverflow = false,
}: FitTabsInput): FitTabsResult {
  const gaps = (count: number) => gap * Math.max(0, count - 1);
  const mins = tabs.map(least);
  const all = tabs.map((_, i) => i);
  const roomAll = room - gaps(tabs.length);
  const spare = overflowShown ? TAB_FIT_HYSTERESIS : 0;

  if (tabs.length <= 1 || (!holdOverflow && sum(mins) <= roomAll - spare)) {
    if (tabs.length === 1 && !tabs[0]!.pinned && mins[0]! > roomAll) {
      mins[0] = Math.max(TAB_FLOOR, roomAll);
    }
    return { overflow: false, widths: capsAt(tabs, mins, all, roomAll), hidden: [] };
  }

  const roomLeft = room - reserve;
  const keep = new Set(all.filter((i) => tabs[i]!.pinned));
  let used = keep.size ? sum([...keep].map((i) => mins[i]!)) + gaps(keep.size) : -gap;
  for (const i of all) {
    if (keep.has(i)) continue;
    const width = readable(tabs[i]!);
    if (used + gap + width <= roomLeft) {
      keep.add(i);
      used += gap + width;
      mins[i] = width;
    }
  }

  const front = all.find((i) => tabs[i]!.front) ?? all.find((i) => !tabs[i]!.pinned);
  if (front !== undefined && !keep.has(front)) {
    const width = readable(tabs[front]!);
    const kept = all.filter((i) => keep.has(i) && !tabs[i]!.pinned);
    while (kept.length && used + gap + width > roomLeft) {
      const last = kept.pop()!;
      keep.delete(last);
      used -= gap + mins[last]!;
    }
    keep.add(front);
    used += gap + width;
    mins[front] = Math.min(width, Math.max(TAB_FLOOR, width - (used - roomLeft)));
  }

  const visible = all.filter((i) => keep.has(i));
  const hidden = all.filter((i) => !keep.has(i));
  return {
    overflow: true,
    widths: capsAt(tabs, mins, visible, roomLeft - gaps(visible.length)),
    hidden,
  };
}

export type FitSqueezedInput = {
  natural: readonly number[];
  room: number;
  gap: number;
};

export type FitSqueezedResult = {
  widths: (number | null)[];
  hidden: number[];
};

export function fitSqueezedTabs({ natural, room, gap }: FitSqueezedInput): FitSqueezedResult {
  const mins = natural.map((width) => Math.min(width, TAB_FLOOR));
  let count = natural.length;
  while (count > 0 && sum(mins.slice(0, count)) + gap * count > room) count -= 1;
  const widths: (number | null)[] = natural.map(() => null);
  const level = waterLevel(natural.slice(0, count), mins.slice(0, count), room - gap * count);
  if (level !== Infinity) {
    for (let i = 0; i < count; i += 1) widths[i] = Math.max(mins[i]!, Math.min(natural[i]!, level));
  }
  return { widths, hidden: natural.map((_, i) => i).slice(count) };
}

export type FitBarInput = FitTabsInput & {
  squeezed: readonly number[];
};

export type FitBarResult = {
  overflow: boolean;
  own: FitTabsResult;
  squeezed: FitSqueezedResult;
};

export function fitBar(input: FitBarInput): FitBarResult {
  const { tabs, room, gap, reserve, overflowShown, holdOverflow = false } = input;
  const natural = input.squeezed;
  const squeezedIn = (own: FitTabsResult, roomNow: number): FitSqueezedResult => {
    if (own.overflow) return { widths: natural.map(() => null), hidden: natural.map((_, i) => i) };
    const used =
      tabs.reduce((total, tab, i) => total + (own.widths[i] ?? tab.natural), 0) +
      gap * Math.max(0, tabs.length - 1);
    return fitSqueezedTabs({ natural, room: roomNow - used, gap });
  };
  const own = fitTabs(input);
  const spare = overflowShown ? TAB_FIT_HYSTERESIS : 0;
  const squeezedOverflow =
    natural.length > 0 && (holdOverflow || squeezedIn(own, room - spare).hidden.length > 0);
  if (own.overflow || !squeezedOverflow) {
    return { overflow: own.overflow, own, squeezed: squeezedIn(own, room) };
  }
  const refit = fitTabs({ tabs, room: room - reserve, gap, reserve: 0, overflowShown: false });
  return { overflow: true, own: refit, squeezed: squeezedIn(refit, room - reserve) };
}

export function createFitGuard(limit = 6, windowMs = 1000) {
  let count = 0;
  let since = -Infinity;
  return {
    windowMs,
    change(now: number) {
      if (now - since > windowMs) {
        count = 0;
        since = now;
      }
      count += 1;
      return count > limit;
    },
    holding(now: number) {
      return count > limit && now - since <= windowMs;
    },
    get tripped() {
      return count === limit + 1;
    },
  };
}
