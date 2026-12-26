import { h, nextTick, type VNodeRef } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it } from "vitest";

import "../../styles.css";
import VirtualList from "./VirtualList.vue";
import type { VirtualListApi, VirtualListItemRenderProps } from "./virtual-list.types";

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
const renderRow = (props: unknown) => {
  const { domRef, item, style } = props as VirtualListItemRenderProps<Row>;
  const rowRef: VNodeRef | undefined = domRef
    ? (element) => domRef(element instanceof Element ? element : null)
    : undefined;
  return h(
    "div",
    {
      ref: rowRef,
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

async function mountList(options: { rows?: Row[]; keepAnchor?: boolean } = {}) {
  const rows = options.rows ?? makeRows(2000);
  const api: { value: VirtualListApi | undefined } = { value: undefined };
  const wrapper = mount(VirtualList, {
    attachTo: document.body,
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
    },
  });
  mounted.push(wrapper);
  const list = wrapper.get('[data-slot="virtual-list"]').element as HTMLElement;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (list.querySelector("[data-row]")) break;
    await frame();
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
});
