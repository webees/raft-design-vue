import { defineComponent, h, nextTick, type Component, type VNodeChild, type VNodeRef } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it } from "vitest";

import "../../styles.css";
import VirtualList from "./VirtualList.vue";
import type {
  VirtualListApi,
  VirtualListMeasuredRef,
  VirtualListRenderColInfo,
  VirtualListItemRenderProps,
  VirtualListRenderItemWithColsInfo,
} from "./virtual-list.types";

type Row = { key: string; index: number };

const mounted: VueWrapper[] = [];
const frame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

async function settle(count = 4) {
  for (let index = 0; index < count; index += 1) {
    await frame();
  }
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = "";
});

function makeRows(count: number): Row[] {
  return Array.from({ length: count }, (_, index) => ({ key: `row-${index}`, index }));
}

const getKey = (row: unknown) => (row as Row).key;
const List = VirtualList as unknown as Component;
const asVNodeRef = (measured: VirtualListMeasuredRef | null): VNodeRef | undefined =>
  measured ? (element) => measured(element instanceof Element ? element : null) : undefined;
const renderRow = (props: unknown) => {
  const { domRef, item, style } = props as VirtualListItemRenderProps<Row>;
  return h(
    "div",
    {
      ref: asVNodeRef(domRef),
      "data-row": item.key,
      style: {
        alignItems: "center",
        display: "flex",
        height: "30px",
        ...style,
      },
    },
    [
      h("span", item.key),
      h(
        "button",
        {
          type: "button",
          "data-button": item.key,
        },
        "Open",
      ),
    ],
  );
};

async function mountList(
  options: {
    rows?: Row[];
    keepAnchor?: boolean;
    props?: Record<string, unknown>;
    slots?: Record<string, (props: unknown) => VNodeChild>;
  } = {},
) {
  const rows = options.rows ?? makeRows(2000);
  const api: { value: VirtualListApi | undefined } = { value: undefined };
  const wrapper = mount(List, {
    attachTo: document.body,
    slots: options.slots,
    props: {
      componentRef: api,
      getKey,
      itemEstimatedSize: 30,
      itemMinSize: 30,
      itemResizable: true,
      items: rows,
      keepAnchorOnItemsChange: options.keepAnchor,
      style: { height: "400px", width: "480px" },
      children: renderRow,
      ...options.props,
    },
  });
  mounted.push(wrapper);
  const list = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
  if (rows.length > 0) {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      if (list.querySelector("[data-row]")) break;
      await frame();
    }
  }
  await settle();
  return { api, list, rows, wrapper };
}

describe("VirtualList in real layout", () => {
  it("virtualizes real rows and handles scroller-only keyboard navigation", async () => {
    const { list } = await mountList();
    const initialRows = list.querySelectorAll("[data-row]");
    expect(initialRows.length).toBeGreaterThan(3);
    expect(initialRows.length).toBeLessThan(60);
    expect(list.querySelector('[data-row="row-1999"]')).toBeNull();

    list.focus();
    await userEvent.keyboard("{PageDown}");
    await settle();
    expect(list.scrollTop).toBeCloseTo(list.clientHeight - 32, 0);

    await userEvent.keyboard("{End}");
    await settle(8);
    expect(list.scrollHeight - list.scrollTop - list.clientHeight).toBeLessThan(100);
    expect(list.querySelector('[data-row="row-1999"]')).not.toBeNull();

    await userEvent.keyboard("{Home}");
    await settle();
    expect(list.scrollTop).toBe(0);
    expect(list.querySelector('[data-row="row-0"]')).not.toBeNull();
  });

  it("keeps a focused row mounted far out of view until focus leaves the list", async () => {
    const { list } = await mountList();
    const button = list.querySelector<HTMLButtonElement>('[data-button="row-1"]')!;
    button.focus();
    expect(document.activeElement).toBe(button);

    list.scrollTop = 30_000;
    list.dispatchEvent(new Event("scroll"));
    await settle(5);
    expect(list.querySelector('[data-row="row-1"]')).not.toBeNull();
    expect(document.activeElement).toBe(button);
    expect(button.isConnected).toBe(true);

    const outside = document.createElement("input");
    outside.setAttribute("aria-label", "Outside");
    document.body.append(outside);
    let focusOut = 0;
    list.addEventListener("focusout", () => {
      focusOut += 1;
    });
    outside.focus();
    expect(document.activeElement).toBe(outside);
    await nextTick();
    expect(focusOut).toBeGreaterThan(0);
    expect(window.getSelection()?.isCollapsed ?? true).toBe(true);
    await settle();
    expect(list.querySelector('[data-row="row-1"]')).toBeNull();
  });

  it("anchors the row at the view top when real rows are prepended", async () => {
    const original = makeRows(600);
    const { list, wrapper } = await mountList({ rows: original, keepAnchor: true });
    list.scrollTop = 3000;
    list.dispatchEvent(new Event("scroll"));
    await settle();

    const before = list.querySelector<HTMLElement>('[data-row="row-100"]');
    expect(before).not.toBeNull();
    const listTop = list.getBoundingClientRect().top;
    const beforeOffset = before!.getBoundingClientRect().top - listTop;
    expect(Math.abs(beforeOffset)).toBeLessThanOrEqual(2);

    const added = makeRows(10).map((_row, index) => ({
      key: `new-${index}`,
      index: -index - 1,
    }));
    await wrapper.setProps({ items: [...added, ...original] });
    await nextTick();
    await settle(6);

    const after = list.querySelector<HTMLElement>('[data-row="row-100"]');
    expect(after).not.toBeNull();
    const afterOffset = after!.getBoundingClientRect().top - listTop;
    expect(list.scrollTop).toBeGreaterThanOrEqual(3290);
    expect(Math.abs(afterOffset - beforeOffset)).toBeLessThanOrEqual(2);
  });

  it("renders custom columns and item slots, with measured header and footer surfaces", async () => {
    const { list } = await mountList({
      rows: makeRows(8),
      props: {
        children: undefined,
        paddingTop: 12,
        paddingBottom: 8,
        itemsClassName: "custom-items",
        columns: [{ width: 80 }, { width: 120 }],
        header: h("p", { "data-header": "" }, "Header"),
        footer: ({ domRef }: { domRef: VirtualListMeasuredRef }) =>
          h("footer", { ref: asVNodeRef(domRef), "data-footer": "" }, "Footer"),
        footerAfterBottomPadding: h("p", { "data-after": "" }, "After"),
        renderCol: ({ column, item, key, left }: VirtualListRenderColInfo) =>
          h("span", { "data-col": key }, `${(item as Row).key}:${column?.width}:${left}`),
        renderItemWithCols: ({
          endColIndex,
          item,
          startColIndex,
        }: VirtualListRenderItemWithColsInfo) =>
          h("strong", { "data-cols": (item as Row).key }, `${startColIndex}-${endColIndex}`),
      },
      slots: {
        item: (props) => {
          const row = props as VirtualListItemRenderProps<Row>;
          return h("div", { "data-slot-row": row.item.key }, [
            row.renderedCols,
            row.renderedItemWithCols,
          ]);
        },
      },
    });

    expect(list.querySelector("[data-header]")?.textContent).toBe("Header");
    expect(list.querySelector("[data-footer]")?.textContent).toBe("Footer");
    expect(list.querySelector("[data-after]")?.textContent).toBe("After");
    const rows = list.querySelectorAll("[data-slot-row]");
    expect(rows).toHaveLength(8);
    expect(rows[0]?.querySelectorAll("[data-col]")).toHaveLength(2);
    expect(rows[0]?.querySelector('[data-col="0"]')?.textContent).toBe("row-0:80:0");
    expect(rows[0]?.querySelector('[data-col="1"]')?.textContent).toBe("row-0:120:80");
    expect(rows[0]?.querySelector('[data-cols="row-0"]')?.textContent).toBe("0-1");
    expect(
      list.querySelector<HTMLElement>('[data-slot="virtual-list-items"]')?.className,
    ).toContain("custom-items");
  });

  it("renders item components and an empty state with render-function content", async () => {
    const Item = defineComponent({
      props: {
        item: { type: Object as () => Row, required: true },
        renderedCols: { type: null, default: undefined },
      },
      setup(props) {
        return () => h("div", { "data-item-component": props.item.key }, props.item.key);
      },
    });
    const rowList = await mountList({
      rows: makeRows(3),
      props: {
        virtual: false,
        children: undefined,
        ItemComponent: Item,
      },
    });
    expect(rowList.list.querySelectorAll("[data-item-component]")).toHaveLength(3);

    const emptyList = await mountList({
      rows: [],
      props: {
        emptyAlign: "center",
        paddingBottom: 16,
        empty: ({ domRef }: { domRef: VirtualListMeasuredRef }) =>
          h("p", { ref: asVNodeRef(domRef), "data-empty-render": "" }, "Nothing here"),
      },
    });
    expect(emptyList.list.querySelector("[data-empty-render]")?.textContent).toBe("Nothing here");
    expect(emptyList.list.querySelector(".r-virtual-list__empty--center")).not.toBeNull();
    expect(
      emptyList.list.querySelector<HTMLElement>('[data-slot="virtual-list-items"]'),
    ).toBeNull();
  });

  it("navigates programmatically by position, index, key, and pixel offsets", async () => {
    const domRef: { value: HTMLDivElement | null } = { value: null };
    const { api, list } = await mountList({
      rows: makeRows(500),
      props: { domRef },
    });
    const instance = api.value!;
    expect(instance.listElRef.value).toBe(list);
    expect(domRef.value).toBe(list);
    expect(instance.getOffsetTopOfKey("row-10")).toBe(300);
    expect(instance.getOffsetTopOfKey("missing")).toBeUndefined();

    instance.scrollTo(0, 300);
    await settle();
    expect(list.scrollTop).toBeCloseTo(300, 0);

    instance.scrollTo({ key: "missing", top: 60 });
    await settle();
    expect(list.scrollTop).toBeCloseTo(60, 0);

    instance.scrollTo({ index: 100, align: "start" });
    await settle(6);
    expect(list.querySelector('[data-row="row-100"]')).not.toBeNull();
    expect(
      Math.abs(
        list.querySelector<HTMLElement>('[data-row="row-100"]')!.getBoundingClientRect().top -
          list.getBoundingClientRect().top,
      ),
    ).toBeLessThanOrEqual(2);

    instance.scrollTo({ position: "bottom" });
    await settle(8);
    expect(list.scrollHeight - list.scrollTop - list.clientHeight).toBeLessThan(100);

    instance.scrollTo({ position: "top" });
    await settle();
    expect(list.scrollTop).toBe(0);

    instance.scrollTo({ index: -1 });
    await settle();
    expect(list.scrollTop).toBe(0);

    let taskRuns = 0;
    instance.submitScrollAdjustingTask(() => {
      taskRuns += 1;
    });
    await settle(6);
    expect(taskRuns).toBe(3);
    instance.syncViewport();
    instance.refreshListWidth();
  });

  it("honors page occlusion, Shift+Space, and modifier navigation without scrolling controls", async () => {
    const { list } = await mountList({
      rows: makeRows(1000),
      props: { keyboardPageBottomOcclusion: 400 },
    });
    list.focus();
    list.dispatchEvent(
      new KeyboardEvent("keydown", { key: "PageDown", bubbles: true, cancelable: true }),
    );
    await settle();
    expect(list.scrollTop).toBe(0);

    list.scrollTop = 1200;
    list.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: " ",
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle();
    expect(list.scrollTop).toBe(1200);

    const keyboard = await mountList({
      rows: makeRows(1000),
      props: { keyboardPageBottomOcclusion: 0 },
    });
    keyboard.list.focus();
    keyboard.list.scrollTop = 1200;
    keyboard.list.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: " ",
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle();
    expect(keyboard.list.scrollTop).toBe(1200 - (keyboard.list.clientHeight - 32));

    keyboard.list.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        metaKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle(8);
    expect(
      keyboard.list.scrollHeight - keyboard.list.scrollTop - keyboard.list.clientHeight,
    ).toBeLessThan(100);
    keyboard.list.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowUp",
        metaKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle();
    expect(keyboard.list.scrollTop).toBe(0);
  });

  it("remeasures resized rows after scrolling into the middle of the list", async () => {
    const { list } = await mountList();
    list.scrollTop = 3000;
    list.dispatchEvent(new Event("scroll"));
    await settle();

    const row = list.querySelector<HTMLElement>('[data-row="row-100"]');
    expect(row).not.toBeNull();
    const before = list.scrollHeight;
    row!.style.height = "90px";
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await frame();
      if (list.scrollHeight >= before + 55) break;
    }
    expect(list.scrollHeight).toBeGreaterThanOrEqual(before + 55);
    expect(list.scrollTop).toBeGreaterThanOrEqual(2990);
  });

  it("catches wheel input only while it can scroll, and delegates at the edges", async () => {
    const wheelEvents: WheelEvent[] = [];
    const { list } = await mountList({
      rows: makeRows(500),
      props: {
        catchWheel: true,
        onWheel: (event: WheelEvent) => {
          wheelEvents.push(event);
        },
      },
    });
    const inside = new WheelEvent("wheel", {
      deltaY: 120,
      bubbles: true,
      cancelable: true,
    });
    list.dispatchEvent(inside);
    await settle();
    expect(inside.defaultPrevented).toBe(true);
    expect(list.scrollTop).toBeCloseTo(120, 0);
    expect(wheelEvents).toHaveLength(1);

    list.scrollTop = 0;
    const aboveTop = new WheelEvent("wheel", {
      deltaY: -120,
      bubbles: true,
      cancelable: true,
    });
    list.dispatchEvent(aboveTop);
    await settle();
    expect(aboveTop.defaultPrevented).toBe(false);
    expect(wheelEvents).toHaveLength(2);
  });

  it("switches from an empty list to a populated list without stale layout", async () => {
    const { list, wrapper } = await mountList({ rows: [] });
    expect(list.querySelector('[data-slot="virtual-list-empty"]')).not.toBeNull();
    await wrapper.setProps({ items: makeRows(20) });
    await nextTick();
    await settle(4);
    expect(list.querySelector('[data-row="row-0"]')).not.toBeNull();
    expect(list.querySelectorAll("[data-row]").length).toBeLessThanOrEqual(20);
  });
});
