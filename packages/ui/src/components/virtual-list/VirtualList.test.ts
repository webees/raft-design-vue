import type { Component } from "vue";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import VirtualList from "./VirtualList.vue";
import { getResizeObserverDelegate } from "./resize-observer-delegate";
import type { VirtualListApi, VirtualListItemRenderProps } from "./virtual-list.types";

enableAutoUnmount(afterEach);

const items = Array.from({ length: 200 }, (_, index) => ({
  id: `row-${index}`,
  label: `Row ${index}`,
}));

const renderRow = (row: unknown) =>
  h("span", { class: "row" }, (row as { item: { label: string } }).item.label);

const getKey = (item: unknown) => (item as (typeof items)[number]).id;
const List = VirtualList as unknown as Component;

function stubViewport(height = 400, width = 480) {
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get() {
      return this.getAttribute("data-slot") === "virtual-list" ? height : 40;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get() {
      return this.getAttribute("data-slot") === "virtual-list" ? width : 480;
    },
  });
}

describe("VirtualList", () => {
  it("renders a window of rows, not every item", async () => {
    stubViewport();
    const wrapper = mount(List, {
      props: {
        items,
        getKey,
        itemEstimatedSize: 40,
        itemMinSize: 40,
        class: "h-[400px]",
        children: renderRow,
      },
    });
    await nextTick();
    const rendered = wrapper.findAll(".row");
    expect(rendered.length).toBeGreaterThan(0);
    expect(rendered.length).toBeLessThan(items.length);
    expect(wrapper.find('[data-slot="virtual-list-items"]').exists()).toBe(true);
  });

  it("scrolls to an item by key and keeps rendering around it", async () => {
    stubViewport();
    const wrapper = mount(List, {
      props: {
        items,
        getKey,
        itemEstimatedSize: 40,
        itemMinSize: 40,
        children: renderRow,
      },
    });
    await nextTick();
    const api = wrapper.vm as unknown as {
      scrollTo: (options: { key: string; align: "center"; behavior: "instant" }) => void;
      getOffsetTopOfKey: (key: string) => number | undefined;
    };
    expect(api.getOffsetTopOfKey("row-150")).toBe(6000);
    api.scrollTo({ key: "row-150", align: "center", behavior: "instant" });
    await nextTick();
    const labels = wrapper.findAll(".row").map((node) => node.text());
    expect(labels).toContain("Row 150");
  });

  it("debounces the jump to the smallest scroll that reveals the row", async () => {
    stubViewport();
    const wrapper = mount(VirtualList, {
      props: {
        items,
        getKey,
        itemEstimatedSize: 40,
        itemMinSize: 40,
        children: renderRow,
      },
    });
    await nextTick();
    const api = wrapper.vm as unknown as {
      scrollTo: (options: { index: number; debounce?: boolean; behavior: "instant" }) => void;
    };
    const list = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;

    api.scrollTo({ index: 1, behavior: "instant" });
    expect(list.scrollTop).toBe(0);

    api.scrollTo({ index: 1, debounce: false, behavior: "instant" });
    expect(list.scrollTop).toBe(40);
  });

  it("renders every row when virtualization is off", async () => {
    stubViewport();
    const wrapper = mount(VirtualList, {
      props: {
        items,
        getKey,
        itemEstimatedSize: 40,
        itemMinSize: 40,
        virtual: false,
        children: renderRow,
      },
    });
    await nextTick();
    expect(wrapper.findAll(".row").length).toBe(items.length);
  });

  it("reports render thrashing through onRenderAnomaly", async () => {
    stubViewport();
    const anomalies: unknown[] = [];
    const wrapper = mount(VirtualList, {
      props: {
        items,
        getKey,
        itemEstimatedSize: 40,
        itemMinSize: 40,
        onRenderAnomaly: (anomaly: unknown) => anomalies.push(anomaly),
        children: renderRow,
      },
    });
    await nextTick();
    const root = wrapper.element as HTMLElement;
    for (let index = 0; index < 130; index += 1) {
      root.scrollTop = index % 2 === 0 ? 0 : 6000;
      root.dispatchEvent(new Event("scroll"));
    }
    await nextTick();
    expect(anomalies.length).toBeGreaterThan(0);
    expect(anomalies[0]).toMatchObject({ type: "renderThrashing" });
  });

  it("renders item components, item slots, and the default row wrapper", async () => {
    stubViewport();
    const Item = defineComponent({
      props: { item: { type: Object as () => (typeof items)[number], required: true } },
      setup(props) {
        return () => h("span", { class: "item-component" }, props.item.label);
      },
    });
    const rows = items.slice(0, 3);
    const byComponent = mount(VirtualList, {
      props: { items: rows, getKey, virtual: false, ItemComponent: Item },
    });
    const bySlot = mount(List, {
      props: { items: rows, getKey, virtual: false },
      slots: {
        item: (row: unknown) =>
          h(
            "span",
            { class: "slotted-row" },
            (row as VirtualListItemRenderProps<(typeof items)[number]>).item.label,
          ),
      },
    });
    const byDefault = mount(VirtualList, {
      props: { items: rows, getKey, virtual: false },
    });
    await nextTick();
    expect(byComponent.findAll(".item-component").map((node) => node.text())).toEqual([
      "Row 0",
      "Row 1",
      "Row 2",
    ]);
    expect(bySlot.findAll(".slotted-row").map((node) => node.text())).toEqual([
      "Row 0",
      "Row 1",
      "Row 2",
    ]);
    expect(byDefault.findAll(".r-virtual-list__item")).toHaveLength(3);
  });

  it("renders columns, visible-item props, surface defaults, and empty content", async () => {
    stubViewport(400, 480);
    const wrapper = mount(List, {
      props: {
        items: items.slice(0, 4),
        getKey,
        columns: [{ width: 100 }, { width: 200 }],
        visibleItemsTag: "ol",
        visibleItemsProps: { "aria-label": "Rows" },
        itemsClassName: "extra-item-class",
        header: h("header", { class: "list-header" }, "Header"),
        footer: h("footer", { class: "list-footer" }, "Footer"),
        footerAfterBottomPadding: h("p", { class: "list-after" }, "After"),
        renderCol: (info: { key: number; item: unknown; left: number }) =>
          h(
            "i",
            { class: "column", "data-col": info.key },
            `${(info.item as (typeof items)[number]).id}:${info.left}`,
          ),
        renderItemWithCols: (info: { item: unknown; startColIndex: number; endColIndex: number }) =>
          h(
            "b",
            { class: "item-cols" },
            `${(info.item as (typeof items)[number]).id}:${info.startColIndex}-${info.endColIndex}`,
          ),
      },
      slots: {
        item: (row: unknown) => {
          const props = row as VirtualListItemRenderProps<(typeof items)[number]>;
          return h("span", { class: "column-row" }, [
            props.renderedCols,
            props.renderedItemWithCols,
          ]);
        },
      },
    });
    await nextTick();
    expect(wrapper.findAll(".column-row")).toHaveLength(4);
    expect(wrapper.findAll(".column").length).toBeGreaterThanOrEqual(4);
    expect(wrapper.findAll(".item-cols")).toHaveLength(4);
    expect(wrapper.find(".list-header").text()).toBe("Header");
    expect(wrapper.find(".list-footer").text()).toBe("Footer");
    expect(wrapper.find(".list-after").text()).toBe("After");
    expect(
      wrapper.find('ol[data-slot="virtual-list-visible-items"]').attributes("aria-label"),
    ).toBe("Rows");
    expect(wrapper.findAll(".r-virtual-list__item.extra-item-class")).toHaveLength(4);

    const empty = mount(VirtualList, {
      props: {
        items: [],
        getKey,
        empty: () => h("p", { class: "empty-function" }, "Empty"),
        emptyAlign: "center",
        paddingBottom: 12,
        printable: true,
        showScrollbar: true,
      },
    });
    await nextTick();
    expect(empty.find(".empty-function").text()).toBe("Empty");
    expect(empty.classes()).toContain("r-virtual-list--empty-centered");
    expect(empty.classes()).toContain("r-virtual-list--printable");
    expect(empty.classes()).toContain("r-virtual-list--show-scrollbar");
    expect(empty.find('[data-slot="virtual-list-items"]').exists()).toBe(false);

    const slotted = mount(VirtualList, {
      props: { items: [], getKey, header: h("span", { class: "header-prop" }, "Prop") },
      slots: { header: () => h("span", { class: "header-slot" }, "Slot") },
    });
    await nextTick();
    expect(slotted.find(".header-slot").exists()).toBe(true);
  });

  it("supports programmatic scroll positions, missing keys, and adjusting tasks", async () => {
    stubViewport();
    const ref: { value: VirtualListApi | undefined } = { value: undefined };
    const domRef: { value: HTMLDivElement | null } = { value: null };
    mount(VirtualList, {
      props: { items, getKey, domRef, componentRef: ref, itemEstimatedSize: 40 },
    });
    await nextTick();
    const api = ref.value!;
    expect(api.listElRef.value).not.toBeNull();
    expect(domRef.value).toBe(api.listElRef.value);
    expect(api.getOffsetTopOfKey("row-4")).toBe(160);
    expect(api.getOffsetTopOfKey("missing")).toBeUndefined();

    const list = api.listElRef.value!;
    const calls: ScrollToOptions[] = [];
    Object.defineProperty(list, "scrollTo", {
      configurable: true,
      value(options: ScrollToOptions) {
        calls.push(options);
        if (options.top !== undefined) list.scrollTop = options.top;
        if (options.left !== undefined) list.scrollLeft = options.left;
      },
    });

    api.scrollTo(70, 80);
    expect(calls.at(-1)).toMatchObject({ left: 70, top: 80 });
    api.scrollTo({ top: 30, left: 10 });
    expect(calls.at(-1)).toMatchObject({ top: 30, left: 10 });
    api.scrollTo({ key: "missing", top: 40 });
    expect(calls.at(-1)).toMatchObject({ top: 40 });
    api.scrollTo({ position: "top" });
    expect(calls.at(-1)).toMatchObject({ top: 0 });
    api.scrollTo({ position: "bottom" });
    expect(calls.at(-1)?.top).toBeGreaterThan(0);
    api.scrollTo({ index: 9999 });
    const before = list.scrollTop;
    api.scrollTo({ index: -1 });
    expect(list.scrollTop).toBe(before);
    api.refreshListWidth();

    let taskRuns = 0;
    api.submitScrollAdjustingTask(() => {
      taskRuns += 1;
    });
    expect(taskRuns).toBe(1);
    await nextTick();
    expect(taskRuns).toBe(2);
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    expect(taskRuns).toBe(3);
    expect(api.listElRef.value).toBe(list);
  });

  it("supports scroller keyboard and wheel navigation", async () => {
    stubViewport();
    const wheelEvents: WheelEvent[] = [];
    const scrollEvents: Event[] = [];
    const wrapper = mount(VirtualList, {
      props: {
        items,
        getKey,
        itemEstimatedSize: 40,
        itemMinSize: 40,
        catchWheel: true,
        focusable: true,
        keyboardPageBottomOcclusion: 100,
        onWheel: (event: WheelEvent) => wheelEvents.push(event),
        onScroll: (event: Event) => scrollEvents.push(event),
        children: renderRow,
      },
    });
    await nextTick();
    const list = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
    const calls: ScrollToOptions[] = [];
    Object.defineProperty(list, "scrollTo", {
      configurable: true,
      value(options: ScrollToOptions) {
        calls.push(options);
        if (options.top !== undefined) list.scrollTop = options.top;
      },
    });
    Object.defineProperties(list, {
      offsetHeight: { configurable: true, value: 400 },
      scrollHeight: { configurable: true, value: 8_000 },
    });
    const keydown = (init: KeyboardEventInit) => {
      const event = new KeyboardEvent("keydown", {
        bubbles: true,
        cancelable: true,
        ...init,
      });
      list.dispatchEvent(event);
      return event;
    };

    list.focus();
    const pageDown = keydown({ key: "PageDown" });
    await nextTick();
    expect(pageDown.defaultPrevented).toBe(true);
    expect(list.scrollTop).toBe(400 - 100 - 32);
    keydown({ key: "PageUp" });
    await nextTick();
    expect(list.scrollTop).toBe(0);

    list.scrollTop = 1000;
    keydown({ key: " ", shiftKey: true });
    await nextTick();
    expect(list.scrollTop).toBe(1000 - (400 - 100 - 32));
    keydown({ key: "Home" });
    expect(calls.at(-1)).toMatchObject({ top: 0 });
    keydown({ key: "End" });
    expect(calls.at(-1)?.top).toBeGreaterThan(0);
    keydown({ key: "ArrowDown", metaKey: true });
    expect(calls.at(-1)?.top).toBeGreaterThan(0);
    keydown({ key: "ArrowUp", metaKey: true });
    expect(calls.at(-1)).toMatchObject({ top: 0 });

    const plainArrow = keydown({ key: "ArrowDown" });
    expect(plainArrow.defaultPrevented).toBe(false);
    const prevented = new KeyboardEvent("keydown", {
      key: "PageDown",
      bubbles: true,
      cancelable: true,
    });
    prevented.preventDefault();
    list.dispatchEvent(prevented);

    list.scrollTop = 100;
    const wheel = new WheelEvent("wheel", {
      deltaY: 120,
      bubbles: true,
      cancelable: true,
    });
    list.dispatchEvent(wheel);
    await nextTick();
    expect(wheel.defaultPrevented).toBe(true);
    expect(wheelEvents).toHaveLength(1);

    list.scrollTop = 0;
    const edgeWheel = new WheelEvent("wheel", {
      deltaY: -120,
      bubbles: true,
      cancelable: true,
    });
    list.dispatchEvent(edgeWheel);
    expect(edgeWheel.defaultPrevented).toBe(false);
    expect(wheelEvents).toHaveLength(2);
    list.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(scrollEvents).toHaveLength(1);
  });

  it("keeps a focused row mounted, then releases it after focus leaves", async () => {
    stubViewport();
    const focusableRow = (row: unknown) =>
      h(
        "button",
        { class: "row", type: "button" },
        (row as { item: { label: string } }).item.label,
      );
    const wrapper = mount(List, {
      attachTo: document.body,
      props: {
        items,
        getKey,
        itemEstimatedSize: 40,
        itemMinSize: 40,
      },
      slots: { item: focusableRow },
    });
    await nextTick();
    const list = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
    const row = wrapper.findAll(".row").find((candidate) => candidate.text() === "Row 0")!;
    const button = row.element as HTMLButtonElement;
    button.focus();
    list.scrollTop = 4_000;
    list.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(wrapper.findAll(".row").some((candidate) => candidate.text() === "Row 0")).toBe(true);

    const outside = document.createElement("input");
    document.body.append(outside);
    outside.focus();
    button.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }));
    await nextTick();
    await nextTick();
    expect(wrapper.findAll(".row").some((candidate) => candidate.text() === "Row 0")).toBe(false);
    outside.remove();
  });

  it("keeps a selected row mounted until the selection collapses", async () => {
    stubViewport();
    const wrapper = mount(List, {
      attachTo: document.body,
      props: {
        items,
        getKey,
        itemEstimatedSize: 40,
        itemMinSize: 40,
      },
      slots: { item: renderRow },
    });
    await nextTick();
    const list = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
    const first = wrapper.findAll(".row").find((candidate) => candidate.text() === "Row 0")!;
    const range = document.createRange();
    range.selectNodeContents(first.element);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);

    list.scrollTop = 4_000;
    list.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(wrapper.findAll(".row").some((candidate) => candidate.text() === "Row 0")).toBe(true);

    selection.removeAllRanges();
    list.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(wrapper.findAll(".row").some((candidate) => candidate.text() === "Row 0")).toBe(false);
  });

  it("keeps item-resizable spacing in min-height and restores height for fixed rows", async () => {
    stubViewport();
    let contentResizes = 0;
    const wrapper = mount(VirtualList, {
      props: {
        items,
        getKey,
        itemEstimatedSize: 40,
        itemMinSize: 40,
        itemResizable: true,
        onContentResize: () => {
          contentResizes += 1;
        },
        children: renderRow,
      },
    });
    await nextTick();
    const list = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
    const itemsEl = wrapper.get('[data-slot="virtual-list-items"]').element as HTMLElement;
    expect(itemsEl.style.minHeight).toBe("8000px");
    expect(itemsEl.style.height).toBe("");

    await wrapper.setProps({ itemResizable: false, virtual: false });
    await nextTick();
    await wrapper.setProps({ virtual: true });
    list.scrollTop = 2_000;
    list.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(itemsEl.style.minHeight).toBe("");
    expect(itemsEl.style.height).toBe("8000px");
    expect(contentResizes).toBeGreaterThan(0);
  });

  it("measures resizable rows and compensates a resized row before its visible offset", async () => {
    stubViewport();
    const heights = new Map<number, number>();
    const heightOf = (index: number) => heights.get(index) ?? 60;
    const visualTop = (index: number) => {
      let top = 0;
      for (let current = 0; current < index; current += 1) {
        top += heightOf(current);
      }
      return top;
    };
    const MeasuredRow = defineComponent({
      name: "MeasuredVirtualRow",
      props: {
        item: { required: true, type: Object },
        domRef: Function,
      },
      setup(props) {
        return () =>
          h(
            "div",
            {
              class: "measured-row",
              "data-index": Number.parseInt((props.item as { id: string }).id.slice(4), 10),
              ref: (element) => {
                const row = element instanceof HTMLElement ? element : null;
                if (row) {
                  const index = Number.parseInt((props.item as { id: string }).id.slice(4), 10);
                  Object.defineProperty(row, "offsetParent", {
                    configurable: true,
                    get: () => row.closest('[data-slot="virtual-list-visible-items"]'),
                  });
                  Object.defineProperty(row, "offsetTop", {
                    configurable: true,
                    get: () => visualTop(index),
                  });
                  row.getBoundingClientRect = () =>
                    new DOMRect(0, visualTop(index), 480, heightOf(index));
                }
                (props.domRef as ((element: HTMLElement | null) => void) | undefined)?.(row);
              },
            },
            (props.item as { label: string }).label,
          );
      },
    });
    const wrapper = mount(VirtualList, {
      attachTo: document.body,
      props: {
        ItemComponent: MeasuredRow,
        itemEstimatedSize: 40,
        itemMinSize: 40,
        itemResizable: true,
        items,
        getKey,
      },
    });
    const visible = wrapper.get('[data-slot="virtual-list-visible-items"]').element as HTMLElement;
    const renderedRows = () => Array.from(visible.querySelectorAll<HTMLElement>(".measured-row"));
    const renderedHeight = () =>
      renderedRows().reduce(
        (total, row) => total + heightOf(Number.parseInt(row.dataset.index ?? "0", 10)),
        0,
      );
    Object.defineProperty(visible, "offsetHeight", {
      configurable: true,
      get: renderedHeight,
    });
    Object.defineProperty(visible, "clientHeight", {
      configurable: true,
      get: renderedHeight,
    });
    visible.getBoundingClientRect = () => new DOMRect(0, 0, 480, renderedHeight());

    await Promise.resolve();
    await nextTick();
    const itemsEl = wrapper.get('[data-slot="virtual-list-items"]').element as HTMLElement;
    const before = Number.parseFloat(itemsEl.style.minHeight);
    const firstRow = visible.querySelector<HTMLElement>(".measured-row")!;
    const firstIndex = Number.parseInt(
      firstRow.getAttribute("data-virtual-list-item-key")!.slice(4),
      10,
    );

    heights.set(firstIndex, 80);
    getResizeObserverDelegate().callback([{ target: firstRow } as unknown as ResizeObserverEntry]);
    await nextTick();
    expect(Number.parseFloat(itemsEl.style.minHeight)).toBe(before + 20);
  });

  it("honors default scroll, reports root resizes, and skips hidden resize notifications", async () => {
    stubViewport();
    const OriginalResizeObserver = globalThis.ResizeObserver;
    let resizeCallback: ResizeObserverCallback | undefined;
    let disconnected = false;
    globalThis.ResizeObserver = class {
      constructor(callback: ResizeObserverCallback) {
        resizeCallback = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {
        disconnected = true;
      }
    } as unknown as typeof ResizeObserver;
    const onResize = vi.fn();
    const wrapper = mount(VirtualList, {
      attachTo: document.body,
      props: {
        items,
        getKey,
        itemEstimatedSize: 40,
        defaultScrollIndex: 20,
        onResize,
      },
    });
    try {
      await nextTick();
      await nextTick();
      const root = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
      expect(root.scrollTop).toBeGreaterThan(0);
      resizeCallback?.([{ target: root } as unknown as ResizeObserverEntry], {} as ResizeObserver);
      expect(onResize).toHaveBeenCalledOnce();
      root.style.display = "none";
      resizeCallback?.([{ target: root } as unknown as ResizeObserverEntry], {} as ResizeObserver);
      expect(onResize).toHaveBeenCalledOnce();
      wrapper.unmount();
      expect(disconnected).toBe(true);
    } finally {
      wrapper.unmount();
      globalThis.ResizeObserver = OriginalResizeObserver;
    }
  });

  it("resets scroll and measurements on session changes and rebuilds for item updates", async () => {
    stubViewport();
    const wrapper = mount(List, {
      attachTo: document.body,
      props: {
        items: items.slice(0, 100),
        getKey,
        itemEstimatedSize: 40,
        itemMinSize: 40,
        itemResizable: true,
        sessionId: "a",
      },
      slots: { item: renderRow },
    });
    await nextTick();
    const root = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
    const itemsEl = wrapper.get('[data-slot="virtual-list-items"]').element as HTMLElement;
    Object.defineProperty(root, "scrollBy", {
      configurable: true,
      value: (_left: number, top: number) => {
        root.scrollTop += top;
      },
    });
    const initialHeight = Number.parseFloat(itemsEl.style.minHeight);
    root.scrollTop = 800;
    await wrapper.setProps({ itemEstimatedSize: 60 });
    await vi.waitFor(() =>
      expect(Number.parseFloat(itemsEl.style.minHeight)).toBeGreaterThan(initialHeight),
    );

    await wrapper.setProps({ sessionId: "b" });
    await nextTick();
    expect(root.scrollTop).toBe(0);
    await wrapper.setProps({ virtual: false });
    await nextTick();
    await wrapper.setProps({ virtual: true });
    await nextTick();
    const beforeShrink = Number.parseFloat(itemsEl.style.minHeight);
    await wrapper.setProps({ items: items.slice(0, 5) });
    await vi.waitFor(() =>
      expect(Number.parseFloat(itemsEl.style.minHeight)).toBeLessThan(beforeShrink),
    );
  });

  it("anchors the visible row when items prepend with keepAnchorOnItemsChange", async () => {
    stubViewport();
    const ref: { value: VirtualListApi | undefined } = { value: undefined };
    const wrapper = mount(List, {
      attachTo: document.body,
      props: {
        items,
        getKey,
        itemEstimatedSize: 40,
        itemMinSize: 40,
        defaultScrollIndex: 20,
        keepAnchorOnItemsChange: true,
        componentRef: ref,
      },
      slots: { item: renderRow },
    });
    await vi.waitFor(() => expect(ref.value?.listElRef.value?.scrollTop ?? 0).toBeGreaterThan(0));
    const root = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
    const scrollBefore = root.scrollTop;
    const anchorKey = `row-${Math.floor(scrollBefore / 40)}`;
    const anchorOffset = ref.value!.getOffsetTopOfKey(anchorKey)!;
    const prepended = [{ id: "new-row", label: "New row" }, ...items];
    await wrapper.setProps({ items: prepended });
    await vi.waitFor(() => expect(root.scrollTop).toBeGreaterThan(scrollBefore));
    expect(ref.value!.getOffsetTopOfKey(anchorKey)).toBe(anchorOffset + 40);
    expect(root.scrollTop).toBe(anchorOffset + 40);
  });

  it("prunes disconnected content observers and reports the layout change", async () => {
    stubViewport();
    let footerRef: ((element: HTMLElement | null) => void) | undefined;
    const onContentResize = vi.fn();
    const wrapper = mount(VirtualList, {
      attachTo: document.body,
      props: {
        items: items.slice(0, 3),
        getKey,
        virtual: false,
        onContentResize,
        footer: ({ domRef }) => {
          footerRef = domRef;
          return h(
            "div",
            {
              class: "footer",
              ref: (element) => domRef(element instanceof Element ? element : null),
            },
            "Footer",
          );
        },
      },
    });
    await nextTick();
    expect(footerRef).toBeTypeOf("function");
    wrapper.get(".footer").element.remove();
    footerRef!(null);
    expect(onContentResize).toHaveBeenCalled();
  });

  it("renders empty and footer slots, renderer props and footer-after-padding content", async () => {
    const footer = vi.fn(() => h("div", { class: "footer-renderer" }, "Footer"));
    const empty = mount(List, {
      props: {
        items: [],
        getKey,
        emptyAlign: "start",
        footer,
        footerAfterBottomPadding: h("span", { class: "after-footer" }, "After"),
        paddingBottom: 20,
      },
      slots: { empty: () => h("span", { class: "empty-slot" }, "Nothing") },
    });
    await nextTick();
    expect(footer).toHaveBeenCalledOnce();
    expect(empty.find(".empty-slot").text()).toBe("Nothing");
    expect(empty.find(".footer-renderer").text()).toBe("Footer");
    expect(empty.find(".after-footer").text()).toBe("After");
    expect(empty.classes()).not.toContain("r-virtual-list--empty-centered");

    const footerSlot = mount(List, {
      props: { items: [], getKey },
      slots: { footer: () => h("span", { class: "footer-slot" }, "Slotted") },
    });
    await nextTick();
    expect(footerSlot.find(".footer-slot").text()).toBe("Slotted");
  });

  it("virtualizes horizontal columns using the visible column range", async () => {
    stubViewport(400, 250);
    const columns = Array.from({ length: 20 }, () => ({ width: 100 }));
    const renderCol = vi.fn(({ column, left }: { column: { width: number }; left: number }) =>
      h("span", { class: "column-cell" }, `${left}/${column.width}`),
    );
    const renderItemWithCols = vi.fn(
      ({ item, getLeft }: { item: { label: string }; getLeft: (index: number) => number }) =>
        h("span", { class: "columns-item" }, `${item.label}:${getLeft(2)}:${getLeft(99)}`),
    );
    const wrapper = mount(List, {
      props: {
        items: items.slice(0, 3),
        getKey,
        columns,
        renderCol,
        renderItemWithCols,
        itemEstimatedSize: 40,
        children: (row: {
          renderedCols: ReturnType<typeof h>[] | undefined;
          renderedItemWithCols: ReturnType<typeof h> | undefined;
        }) =>
          h("div", { class: "virtual-row" }, [
            ...(row.renderedCols ?? []),
            row.renderedItemWithCols,
          ]),
      },
    });
    const list = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
    list.scrollLeft = 500;
    list.dispatchEvent(new Event("scroll"));
    await nextTick();

    expect(renderCol).toHaveBeenCalled();
    expect(renderItemWithCols).toHaveBeenCalled();
    expect(wrapper.find(".columns-item").text()).toContain("Row 0:200:0");
    expect(wrapper.findAll(".column-cell").map((node) => node.text())).not.toContain("0/100");
  });

  it("honours keyboard edge conditions, focusability and nested-event targets", async () => {
    stubViewport(400, 480);
    const ref: { value: VirtualListApi | undefined } = { value: undefined };
    const wrapper = mount(List, {
      props: {
        items,
        getKey,
        componentRef: ref,
        keyboardPageBottomOcclusion: 1000,
        itemEstimatedSize: 40,
      },
    });
    await nextTick();
    const list = ref.value!.listElRef.value!;
    Object.defineProperty(list, "scrollHeight", { configurable: true, value: 8000 });
    const blocked = new KeyboardEvent("keydown", {
      key: "PageDown",
      bubbles: true,
      cancelable: true,
    });
    list.dispatchEvent(blocked);
    expect(blocked.defaultPrevented).toBe(false);

    const child = document.createElement("button");
    list.append(child);
    const nested = new KeyboardEvent("keydown", {
      key: "PageDown",
      bubbles: true,
      cancelable: true,
    });
    child.dispatchEvent(nested);
    expect(nested.defaultPrevented).toBe(false);

    await wrapper.setProps({ focusable: false, keyboardPageBottomOcclusion: 0 });
    const unfocused = new KeyboardEvent("keydown", {
      key: "PageDown",
      bubbles: true,
      cancelable: true,
    });
    list.dispatchEvent(unfocused);
    expect(unfocused.defaultPrevented).toBe(false);
  });

  it("forwards wheel events when catching is off or the list is at an edge", async () => {
    stubViewport(400, 480);
    const onWheel = vi.fn();
    const wrapper = mount(List, {
      props: { items, getKey, onWheel, itemEstimatedSize: 40 },
    });
    await nextTick();
    const list = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
    const forwarded = new WheelEvent("wheel", { deltaY: -10, cancelable: true, bubbles: true });
    list.dispatchEvent(forwarded);
    expect(forwarded.defaultPrevented).toBe(false);
    expect(onWheel).not.toHaveBeenCalled();

    await wrapper.setProps({ catchWheel: true });
    Object.defineProperties(list, {
      offsetHeight: { configurable: true, value: 400 },
      scrollHeight: { configurable: true, value: 8000 },
    });
    list.scrollTop = 0;
    const topEdge = new WheelEvent("wheel", { deltaY: -20, cancelable: true, bubbles: true });
    list.dispatchEvent(topEdge);
    expect(topEdge.defaultPrevented).toBe(false);
    expect(onWheel).toHaveBeenCalledOnce();

    const scroll = new WheelEvent("wheel", {
      deltaY: 30,
      deltaX: 15,
      cancelable: true,
      bubbles: true,
    });
    list.dispatchEvent(scroll);
    expect(scroll.defaultPrevented).toBe(true);
    expect(list.scrollTop).toBe(30);
    expect(list.scrollLeft).toBe(15);
    expect(onWheel).toHaveBeenCalledTimes(2);
  });

  it("keeps session-scoped keys, measurement refs and caller root styles", async () => {
    stubViewport();
    const wrapper = mount(List, {
      props: {
        items: items.slice(0, 2),
        getKey,
        sessionId: "pane-a",
        itemResizable: true,
        paddingTop: 16,
        paddingBottom: 16,
        itemsStyle: { background: "red" },
        style: { borderWidth: "1px" },
        class: "caller-list",
        focusable: false,
        emptyAlign: "center",
      },
    });
    await nextTick();
    expect(wrapper.classes()).toContain("caller-list");
    expect(wrapper.attributes("tabindex")).toBe("-1");
    expect((wrapper.element as HTMLElement).style.borderWidth).toBe("1px");
    expect(wrapper.findAll(".r-virtual-list__item").length).toBeGreaterThan(0);
    expect(wrapper.get('[data-slot="virtual-list-items"]').attributes("style")).toContain(
      "padding-top: 16px",
    );
  });
});
