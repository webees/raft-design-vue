import { ownerWindow } from "../../lib/owner-window";
import { fitBar, tabCap, type FitTab } from "./fit-tabs";

export type BarFit = {
  overflow: boolean;
  hidden: string[];
  order: string[];
};

export const NO_FIT: BarFit = { overflow: false, hidden: [], order: [] };

/** What a tab needs with its name in full: its width now, plus what its cut parts hide. */
function naturalWidth(slot: HTMLElement, cap: number) {
  let hidden = 0;
  slot.querySelectorAll<HTMLElement>(".truncate").forEach((part) => {
    if (part.parentElement?.closest(".truncate")) return;
    hidden += Math.max(0, part.scrollWidth - part.clientWidth);
  });
  return Math.min(cap, Math.ceil(slot.offsetWidth + hidden));
}

/** An element's width with its margins (a divider's). */
function outerWidth(element: HTMLElement) {
  const style = ownerWindow(element).getComputedStyle(element);
  return (
    element.offsetWidth + (parseFloat(style.marginLeft) || 0) + (parseFloat(style.marginRight) || 0)
  );
}

/**
 * Measures the bar, fits its tabs (`fitBar`) and applies the result to the
 * tabs' inline widths. The measurement never depends on the last fit's
 * output: every tab is measured whole, unshrunk and uncapped.
 */
export function measureAndFit(
  area: HTMLElement,
  reserve: number,
  overflowShown: boolean,
  holdOverflow: boolean,
): BarFit {
  const list = area.querySelector<HTMLElement>("[role=tablist]");
  const areaPadding = parseFloat(ownerWindow(area).getComputedStyle(area).paddingLeft) || 0;
  const areaWidth = area.clientWidth - areaPadding;
  if (!list) return NO_FIT;
  const slots = [...list.querySelectorAll<HTMLElement>("[data-slot=tab]")];
  // Its own and its merged tabs are fitted alike, in order; a maximized pane's squeezed tabs get what they leave.
  const own = slots.filter((slot) => slot.dataset.squeezed === undefined);
  const mergedDivider = list.querySelector<HTMLElement>("[data-slot=tab-bar-divider][data-merged]");
  if (mergedDivider) mergedDivider.style.display = "";
  const squeezedDivider = list.querySelector<HTMLElement>(
    "[data-slot=tab-bar-divider][data-squeezed]",
  );
  if (squeezedDivider) squeezedDivider.style.display = "";
  const squeezed = slots.filter((slot) => slot.dataset.squeezed !== undefined);
  for (const slot of slots) {
    slot.style.display = "";
    slot.style.maxWidth = "";
  }
  area.querySelectorAll<HTMLElement>("[data-tab-reference-place]").forEach((place) => {
    place.style.display = "";
  });
  const listStyle = ownerWindow(list).getComputedStyle(list);
  const gap = parseFloat(listStyle.columnGap) || 0;
  const padding =
    (parseFloat(listStyle.paddingLeft) || 0) + (parseFloat(listStyle.paddingRight) || 0);
  const extras = [...list.children].filter(
    (child) => !child.matches("[data-slot=tab]") && !child.querySelector("[data-slot=tab]"),
  ) as HTMLElement[];

  // Measure with nothing squeezed: the list at its content width, nothing
  // shrinking and nothing capped by the last fit's room.
  const previous = { width: list.style.width, maxWidth: list.style.maxWidth };
  list.style.width = "max-content";
  list.style.maxWidth = "none";
  for (const slot of slots) {
    slot.style.flexShrink = "0";
    if (slot.dataset.pinned === undefined) slot.style.maxWidth = "none";
  }
  const fixed = extras.reduce((total, extra) => total + outerWidth(extra), 0);
  const tabs: FitTab[] = own.map((slot) => {
    const pinned = slot.dataset.pinned !== undefined;
    const titleOnly = slot.dataset.fit === "title";
    return {
      pinned,
      front: slot.dataset.front !== undefined,
      titleOnly,
      natural: pinned ? slot.offsetWidth : naturalWidth(slot, tabCap({ titleOnly })),
    };
  });
  const squeezedNatural = squeezed.map((slot) =>
    naturalWidth(slot, tabCap({ titleOnly: slot.dataset.fit === "title" })),
  );
  list.style.width = previous.width;
  list.style.maxWidth = previous.maxWidth;
  for (const slot of slots) {
    slot.style.flexShrink = "";
    slot.style.maxWidth = "";
  }

  // The room with no All tabs button. The list is 8px wider than the area: the room it keeps for focus rings.
  const base = areaWidth + (overflowShown ? reserve : 0);
  const room = base + 8 - padding - fixed - gap * extras.length;
  const {
    overflow,
    own: fit,
    squeezed: rest,
  } = fitBar({
    tabs,
    squeezed: squeezedNatural,
    room,
    gap,
    reserve,
    overflowShown,
    holdOverflow,
  });
  own.forEach((slot, i) => {
    const width = fit.widths[i];
    slot.style.maxWidth = width == null ? "" : `${width}px`;
    if (fit.hidden.includes(i)) slot.style.display = "none";
  });
  squeezed.forEach((slot, i) => {
    const width = rest.widths[i];
    slot.style.maxWidth = width == null ? "" : `${width}px`;
    if (rest.hidden.includes(i)) slot.style.display = "none";
  });
  if (squeezedDivider && squeezed.length && rest.hidden.length === squeezed.length) {
    squeezedDivider.style.display = "none";
  }
  // A task's place squeezed to a stub ("#…") says nothing: it goes, and the number and title keep the room.
  area.querySelectorAll<HTMLElement>("[data-tab-reference-place]").forEach((place) => {
    if (place.scrollWidth > place.clientWidth + 1 && place.clientWidth < 44) {
      place.style.display = "none";
    }
  });
  // The divider shows only between tabs: every merged tab, or every own one, in All tabs takes it away too
  // (its room stays counted, so the fit can't chase it).
  const mergedSlots = own.filter((slot) => slot.dataset.merged !== undefined);
  const allHidden = (group: HTMLElement[]) => group.every((slot) => slot.style.display === "none");
  if (
    mergedDivider &&
    (allHidden(mergedSlots) || allHidden(own.filter((slot) => !mergedSlots.includes(slot))))
  ) {
    mergedDivider.style.display = "none";
  }

  return {
    overflow,
    hidden: [
      ...fit.hidden.map((i) => own[i]!.dataset.tabValue ?? ""),
      ...rest.hidden.map((i) => squeezed[i]!.dataset.tabValue ?? ""),
    ],
    order: [...own, ...squeezed].map((slot) => slot.dataset.tabValue ?? ""),
  };
}
