import { afterEach, describe, expect, it, vi } from "vitest";

import {
  BREAK,
  fitPlaceholder,
  keepsArrow,
  measure,
  readingOrder,
  warnEndWithoutScroll,
} from "./fit-toolbar-measure";

const rect = (right: number) =>
  ({ bottom: 10, height: 10, left: 0, right, top: 0, width: right }) as DOMRect;

const measurable = (element: HTMLElement, right: () => number) => {
  Object.defineProperty(element, "getClientRects", {
    configurable: true,
    value: () => [rect(right())] as unknown as DOMRectList,
  });
  Object.defineProperty(element, "getBoundingClientRect", {
    configurable: true,
    value: () => rect(right()),
  });
};

const measuredRoot = () => {
  const root = document.createElement("div");
  root.style.borderRightWidth = "0px";
  root.style.paddingRight = "0px";
  measurable(root, () => 100);
  return root;
};

const visible = <Element extends HTMLElement>(element: Element) => {
  Object.defineProperty(element, "getClientRects", {
    configurable: true,
    value: () =>
      [{ bottom: 1, height: 1, left: 0, right: 1, top: 0, width: 1 }] as unknown as DOMRectList,
  });
  return element;
};

const textWidth = (value: string) => value.length;

describe("fit toolbar measurement helpers", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("truncates long labels at word, character and grapheme boundaries", () => {
    expect(fitPlaceholder("Hello world", 6, textWidth)).toBe("Hello…");
    expect(fitPlaceholder("Hello world", 4, textWidth)).toBe("Hel…");
    expect(fitPlaceholder("abc", 0, textWidth)).toBe("");
    expect(
      fitPlaceholder("e\u0301clair", 2, (value) => value.replace(/\p{Mark}/gu, "").length),
    ).toBe("e\u0301…");
    expect(fitPlaceholder("你好世界", 3, (value) => [...value].length)).toBe("你好…");
  });

  it("keeps a fallback path when Intl.Segmenter is unavailable", () => {
    vi.stubGlobal("Intl", { Segmenter: undefined });
    expect(fitPlaceholder("Hello world", 6, textWidth)).toBe("Hello…");
    expect(fitPlaceholder("你好世界", 3, textWidth)).toBe("你好…");
  });

  it("only keeps arrow keys inside text fields while the caret can still move", () => {
    expect(keepsArrow(document.createElement("button"), true)).toBe(false);

    const input = document.createElement("input");
    input.value = "abcd";
    input.setSelectionRange(0, 0);
    expect(keepsArrow(input, false)).toBe(false);
    expect(keepsArrow(input, true)).toBe(true);
    input.setSelectionRange(2, 2);
    expect(keepsArrow(input, false)).toBe(true);
    input.setSelectionRange(1, 3);
    expect(keepsArrow(input, true)).toBe(true);

    const textarea = document.createElement("textarea");
    textarea.value = "abcd";
    textarea.setSelectionRange(4, 4);
    expect(keepsArrow(textarea, true)).toBe(false);
    expect(keepsArrow(textarea, false)).toBe(true);

    const nullCaret = document.createElement("input");
    Object.defineProperty(nullCaret, "selectionStart", { value: null });
    Object.defineProperty(nullCaret, "selectionEnd", { value: null });
    expect(keepsArrow(nullCaret, true)).toBe(false);

    const restricted = document.createElement("input");
    Object.defineProperty(restricted, "selectionStart", {
      get() {
        throw new Error("unavailable");
      },
    });
    expect(keepsArrow(restricted, true)).toBe(false);
  });

  it("orders visible controls by visual line and DOM order", () => {
    const root = document.createElement("div");
    const secondLine = document.createElement("div");
    secondLine.style.order = "2";
    const firstLine = document.createElement("div");
    firstLine.style.order = "1";
    root.append(secondLine, firstLine);

    const later = visible(document.createElement("button"));
    const earlier = visible(document.createElement("button"));
    const disabled = visible(document.createElement("button"));
    const pointerOnly = visible(document.createElement("button"));
    const focusGuard = visible(document.createElement("button"));
    const inert = visible(document.createElement("button"));
    disabled.disabled = true;
    pointerOnly.dataset.fitPointerOnly = "";
    focusGuard.setAttribute("data-base-ui-focus-guard", "");
    inert.setAttribute("inert", "");

    secondLine.append(later);
    firstLine.append(earlier, disabled, pointerOnly, focusGuard);
    const inertGroup = document.createElement("div");
    inertGroup.setAttribute("inert", "");
    inertGroup.append(inert);
    firstLine.append(inertGroup);
    const hiddenGroup = document.createElement("div");
    hiddenGroup.setAttribute("aria-hidden", "true");
    const hiddenChild = visible(document.createElement("button"));
    hiddenGroup.append(hiddenChild);
    secondLine.append(hiddenGroup);

    expect(readingOrder(root)).toEqual([earlier, later]);
  });

  it("resets attributes and restores scroller offsets before measuring", () => {
    const root = document.createElement("div");
    root.style.columnGap = "8px";
    root.setAttribute("data-fit-wrapping", "");
    const item = document.createElement("div");
    item.dataset.fitId = "item";
    item.dataset.fitSteps = "label:1";
    item.setAttribute("data-fit-label", "");
    item.style.order = "3";
    root.append(item);
    const scroller = document.createElement("div");
    scroller.dataset.fitScroller = "";
    scroller.scrollLeft = 24;
    root.append(scroller);
    const trigger = document.createElement("button");
    trigger.dataset.fitMoreTrigger = "";
    trigger.setAttribute("data-fit-shown", "");
    root.append(trigger);
    const line = document.createElement("i");
    line.setAttribute(BREAK, "");
    root.append(line);

    const applied = measure(root, true);

    expect(applied.items.size).toBe(0);
    expect(applied.more).toEqual([]);
    expect(applied.wrapping).toBe(false);
    expect(root.hasAttribute("data-fit-wrapping")).toBe(false);
    expect(root.style.getPropertyValue("--fit-gap")).toBe("8px");
    expect(item.hasAttribute("data-fit-label")).toBe(false);
    expect(item.style.order).toBe("");
    expect(trigger.hasAttribute("data-fit-shown")).toBe(false);
    expect(root.querySelector(`[${BREAK}]`)).toBeNull();
    expect(scroller.scrollLeft).toBe(24);
  });

  it("takes each queued step until the row fits", () => {
    const root = measuredRoot();
    const item = document.createElement("div");
    item.dataset.fitId = "save";
    item.dataset.fitSteps = "label:1 icon:2";
    measurable(item, () => (item.hasAttribute("data-fit-icon") ? 80 : 120));
    root.append(item);

    const applied = measure(root, true);

    expect(item.hasAttribute("data-fit-label")).toBe(true);
    expect(item.hasAttribute("data-fit-icon")).toBe(true);
    expect(applied.items.get("save")).toEqual(new Set(["label", "icon"]));
    expect(applied.more).toEqual([]);
    expect(applied.wrapping).toBe(false);
  });

  it("moves items into More when every other step still overflows", () => {
    const root = measuredRoot();
    const item = document.createElement("div");
    item.dataset.fitId = "billing";
    item.dataset.fitSteps = "more:1";
    measurable(item, () => 120);
    root.append(item);
    const trigger = document.createElement("button");
    trigger.dataset.fitMoreTrigger = "";
    root.append(trigger);

    const applied = measure(root, true);

    expect(item.hasAttribute("data-fit-more")).toBe(true);
    expect(trigger.hasAttribute("data-fit-shown")).toBe(true);
    expect(applied.more).toEqual(["billing"]);
  });

  it("wraps a group onto its own line and records the wrap", () => {
    const root = measuredRoot();
    const wrapped = document.createElement("div");
    wrapped.dataset.fitId = "filters";
    wrapped.dataset.fitSteps = "wrap:1";
    measurable(wrapped, () => (root.hasAttribute("data-fit-wrapping") ? 60 : 60));
    const sibling = document.createElement("div");
    measurable(sibling, () => (root.hasAttribute("data-fit-wrapping") ? 60 : 120));
    root.append(wrapped, sibling);

    const applied = measure(root, true);

    expect(root.hasAttribute("data-fit-wrapping")).toBe(true);
    expect(wrapped.hasAttribute("data-fit-wrap")).toBe(true);
    expect(wrapped.style.order).toBe("2");
    expect(root.querySelector(`[${BREAK}]`)).not.toBeNull();
    expect(applied.wrapping).toBe(true);
    expect(applied.items.get("filters")).toEqual(new Set(["wrap"]));
  });

  it("checks scrolling group content, fallbacks, and no-wrap groups", () => {
    const root = measuredRoot();
    const hiddenGroup = document.createElement("div");
    hiddenGroup.dataset.fitScroll = "";
    measurable(hiddenGroup, () => 100);
    Object.defineProperty(hiddenGroup, "getClientRects", {
      configurable: true,
      value: () => [],
    });
    const group = document.createElement("div");
    group.dataset.fitScroll = "";
    group.dataset.fitFirstLine = "";
    measurable(group, () => 100);
    const content = document.createElement("span");
    content.dataset.slot = "scroll-area-content";
    const box = document.createElement("span");
    measurable(box, () => 80);
    content.append(box);
    const scroller = document.createElement("span");
    scroller.dataset.fitScroller = "";
    Object.defineProperty(scroller, "clientWidth", { configurable: true, value: 50 });
    group.append(content, scroller);
    const item = document.createElement("span");
    item.dataset.fitId = "label";
    item.dataset.fitSteps = "label:1";
    measurable(item, () => (item.hasAttribute("data-fit-label") ? 60 : 120));
    root.append(hiddenGroup, group, item);

    const applied = measure(root, true);
    expect(applied.items.get("label")).toEqual(new Set(["label"]));
    expect(group.hasAttribute("data-fit-wrap")).toBe(false);
  });

  it("wraps a scrolling group only after its own content overflows", () => {
    const root = measuredRoot();
    const group = document.createElement("div");
    group.dataset.fitScroll = "";
    group.dataset.fitId = "group";
    group.dataset.fitSteps = "wrap:1";
    measurable(group, () => 60);
    Object.defineProperty(group, "clientWidth", { configurable: true, value: 10 });
    Object.defineProperty(group, "scrollWidth", { configurable: true, value: 30 });
    const sibling = document.createElement("div");
    sibling.dataset.fitId = "sibling";
    sibling.dataset.fitSteps = "label:2";
    measurable(sibling, () => (root.hasAttribute("data-fit-wrapping") ? 60 : 120));
    root.append(group, sibling);

    const applied = measure(root, true);
    expect(group.hasAttribute("data-fit-wrap")).toBe(true);
    expect(applied.wrapping).toBe(true);
  });

  it("warns once when an end slot has no scroll overflow", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    warnEndWithoutScroll();
    warnEndWithoutScroll();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
