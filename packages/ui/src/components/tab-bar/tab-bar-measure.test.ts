import { expect, it, vi } from "vitest";

import { measureAndFit, NO_FIT } from "./tab-bar-measure";

const size = (
  element: HTMLElement,
  values: Partial<Record<"offsetWidth" | "clientWidth" | "scrollWidth", number>>,
) => {
  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(element, key, { configurable: true, value });
  }
};

const tab = (
  value: string | undefined,
  width: number,
  options: {
    fit?: "title";
    merged?: boolean;
    pinned?: boolean;
    squeezed?: boolean;
  } = {},
) => {
  const element = document.createElement("div");
  element.dataset.slot = "tab";
  if (value !== undefined) element.dataset.tabValue = value;
  if (options.fit) element.dataset.fit = options.fit;
  if (options.merged) element.dataset.merged = "";
  if (options.pinned) element.dataset.pinned = "";
  if (options.squeezed) element.dataset.squeezed = "";
  size(element, { offsetWidth: width });
  return element;
};

const truncate = (scrollWidth: number, clientWidth: number, nested = false) => {
  const outer = document.createElement("span");
  outer.className = "truncate";
  size(outer, { scrollWidth, clientWidth });
  if (nested) {
    const inner = document.createElement("span");
    inner.className = "truncate";
    size(inner, { scrollWidth: 999, clientWidth: 1 });
    outer.append(inner);
  }
  return outer;
};

it("returns NO_FIT without a tablist", () => {
  expect(measureAndFit(document.createElement("div"), 20, true, true)).toBe(NO_FIT);
});

it("reads styles through the element owner window", () => {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  const foreignDocument = frame.contentDocument!;
  const getComputedStyle = vi.spyOn(frame.contentWindow!, "getComputedStyle").mockReturnValue({
    paddingLeft: "10px",
    paddingRight: "10px",
    columnGap: "4px",
  } as CSSStyleDeclaration);
  const area = foreignDocument.createElement("div");
  size(area, { clientWidth: 120 });
  const list = foreignDocument.createElement("div");
  list.setAttribute("role", "tablist");
  area.append(list);

  expect(measureAndFit(area, 20, true, true)).toEqual(NO_FIT);
  expect(getComputedStyle).toHaveBeenCalledWith(area);
  expect(getComputedStyle).toHaveBeenCalledWith(list);
  frame.remove();
});

it("measures merged, squeezed, pinned, title-only, extra, and reference slots", () => {
  const area = document.createElement("div");
  area.style.paddingLeft = "10px";
  size(area, { clientWidth: 258 });
  const list = document.createElement("div");
  list.setAttribute("role", "tablist");
  list.style.columnGap = "8px";
  list.style.paddingLeft = "4px";
  list.style.paddingRight = "4px";
  list.style.width = "20px";
  list.style.maxWidth = "30px";
  area.append(list);

  const extra = document.createElement("button");
  extra.style.marginLeft = "3px";
  extra.style.marginRight = "not-a-number";
  size(extra, { offsetWidth: 20 });
  const narrowPlace = document.createElement("span");
  narrowPlace.dataset.tabReferencePlace = "";
  size(narrowPlace, { clientWidth: 20, scrollWidth: 80 });
  const widePlace = document.createElement("span");
  widePlace.dataset.tabReferencePlace = "";
  size(widePlace, { clientWidth: 40, scrollWidth: 41 });
  list.append(extra, narrowPlace, widePlace);

  const mergedPinned = tab("pinned", 30, { merged: true, pinned: true });
  const mergedTitle = tab("title", 100, { fit: "title", merged: true });
  mergedTitle.append(truncate(120, 100, true));
  const own = tab("own", 100);
  own.append(truncate(70, 100));
  const squeezed = tab("squeezed", 30, { squeezed: true });
  list.append(mergedPinned, mergedTitle, own, squeezed);
  const mergedDivider = document.createElement("span");
  mergedDivider.dataset.slot = "tab-bar-divider";
  mergedDivider.dataset.merged = "";
  mergedDivider.style.display = "none";
  const squeezedDivider = document.createElement("span");
  squeezedDivider.dataset.slot = "tab-bar-divider";
  squeezedDivider.dataset.squeezed = "";
  squeezedDivider.style.display = "none";
  list.append(mergedDivider, squeezedDivider);

  size(area, { clientWidth: 258 });
  expect(measureAndFit(area, 20, true, false).order).toEqual([
    "pinned",
    "title",
    "own",
    "squeezed",
  ]);

  size(area, { clientWidth: 700 });
  const visible = measureAndFit(area, 20, true, false);
  expect(visible.overflow).toBe(false);
  expect(visible.order).toEqual(["pinned", "title", "own", "squeezed"]);
  expect(visible.hidden).toEqual([]);
  expect(mergedDivider.style.display).toBe("");
  expect(squeezedDivider.style.display).toBe("");
  expect(narrowPlace.style.display).toBe("none");
  expect(widePlace.style.display).toBe("");
  expect(list.style.width).toBe("20px");
  expect(list.style.maxWidth).toBe("30px");

  size(area, { clientWidth: 20 });
  const squeezedFit = measureAndFit(area, 0, false, true);
  expect(squeezedFit.overflow).toBe(true);
  expect(squeezedFit.hidden).toContain("squeezed");
  expect(mergedTitle.style.maxWidth).toMatch(/px$/);
  expect(squeezedDivider.style.display).toBe("none");
  expect(squeezed.style.maxWidth).toBe("");

  size(area, { clientWidth: 60 });
  mergedPinned.dataset.pinned = "";
  own.remove();
  const pinnedVisible = measureAndFit(area, 0, false, false);
  expect(pinnedVisible.overflow).toBe(true);
  expect(mergedDivider.style.display).toBe("none");
});

it("falls back for missing values and hides an empty merged divider group", () => {
  const area = document.createElement("div");
  size(area, { clientWidth: 20 });
  const list = document.createElement("div");
  list.setAttribute("role", "tablist");
  area.append(list);
  const divider = document.createElement("span");
  divider.dataset.slot = "tab-bar-divider";
  divider.dataset.merged = "";
  const missing: string | undefined = undefined;
  list.append(divider, tab("a", 120, { merged: true }), tab(missing, 120, { merged: true }));

  const result = measureAndFit(area, 0, false, false);
  expect(result.hidden).toEqual([""]);
  expect(result.order).toEqual(["a", ""]);
  expect(divider.style.display).toBe("none");
});
