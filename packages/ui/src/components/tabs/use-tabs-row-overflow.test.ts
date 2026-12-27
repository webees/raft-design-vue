import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref, type Ref } from "vue";
import { describe, expect, it, vi } from "vitest";

import { useTabsRowOverflow } from "./use-tabs-row-overflow";

function rowWithActive({
  activeLeft,
  activeWidth = 50,
  clientWidth = 100,
  scrollWidth = 300,
}: {
  activeLeft: number;
  activeWidth?: number;
  clientWidth?: number;
  scrollWidth?: number;
}) {
  const row = document.createElement("div");
  const active = document.createElement("div");
  active.dataset.slot = "tabs-tab";
  active.dataset.active = "";
  Object.assign(row, { scrollLeft: 0 });
  Object.defineProperties(row, {
    clientWidth: { configurable: true, value: clientWidth },
    scrollWidth: { configurable: true, value: scrollWidth },
  });
  Object.defineProperties(active, {
    offsetLeft: { configurable: true, value: activeLeft },
    offsetWidth: { configurable: true, value: activeWidth },
  });
  row.append(active);
  return { active, row };
}

function mountOverflow(enabled = true) {
  let attach!: ReturnType<typeof useTabsRowOverflow>;
  let activeValue!: Ref<number>;
  let enabledValue!: Ref<boolean>;
  const wrapper = mount(
    defineComponent({
      setup() {
        activeValue = ref(0);
        enabledValue = ref(enabled);
        attach = useTabsRowOverflow(activeValue, enabledValue, false);
        return () => h("div");
      },
    }),
  );
  return { activeValue, attach, enabledValue, wrapper };
}

describe("useTabsRowOverflow", () => {
  it("reads inline padding from the active row owner window", () => {
    const frame = document.createElement("iframe");
    document.body.append(frame);
    const documentRef = frame.contentDocument!;
    const getComputedStyle = vi
      .spyOn(frame.contentWindow!, "getComputedStyle")
      .mockReturnValue({ paddingLeft: "8px" } as CSSStyleDeclaration);
    const row = documentRef.createElement("div");
    const active = documentRef.createElement("div");
    active.dataset.slot = "tabs-tab";
    active.dataset.active = "";
    Object.defineProperties(row, {
      clientWidth: { configurable: true, value: 100 },
      scrollWidth: { configurable: true, value: 300 },
    });
    row.append(active);
    const { attach, wrapper } = mountOverflow();

    attach(row);
    expect(getComputedStyle).toHaveBeenCalledWith(row);
    wrapper.unmount();
    getComputedStyle.mockRestore();
    frame.remove();
  });

  it("reveals the active tab when a change crosses either edge", async () => {
    const { active, row } = rowWithActive({ activeLeft: 180 });
    const { activeValue, attach, wrapper } = mountOverflow();
    attach(row);
    expect(row.scrollLeft).toBe(130);

    Object.defineProperty(active, "offsetLeft", { configurable: true, value: 10 });
    row.scrollLeft = 100;
    activeValue.value += 1;
    await nextTick();
    await nextTick();
    expect(row.scrollLeft).toBe(10);
    wrapper.unmount();
  });

  it("leaves a fully visible tab, a narrow row and a missing active tab alone", () => {
    const { active, row } = rowWithActive({ activeLeft: 10, activeWidth: 20 });
    const { attach, wrapper } = mountOverflow();
    attach(row);
    expect(row.scrollLeft).toBe(0);

    active.dataset.slot = "not-a-tab";
    attach(row);
    expect(row.scrollLeft).toBe(0);

    const narrow = rowWithActive({ activeLeft: 10, clientWidth: 300, scrollWidth: 300 });
    attach(narrow.row);
    expect(narrow.row.scrollLeft).toBe(0);
    wrapper.unmount();
  });

  it("does not react to active changes while disabled and detaches on unmount", async () => {
    const { active, row } = rowWithActive({ activeLeft: 180 });
    const { activeValue, attach, enabledValue, wrapper } = mountOverflow(false);
    attach(row);
    activeValue.value += 1;
    await nextTick();
    await nextTick();
    expect(row.scrollLeft).toBe(0);

    enabledValue.value = true;
    await nextTick();
    expect(row.scrollLeft).toBe(130);
    active.dataset.slot = "not-a-tab";
    activeValue.value += 1;
    await nextTick();
    await nextTick();
    expect(row.scrollLeft).toBe(130);
    wrapper.unmount();
    expect(row.hasAttribute("data-overflow")).toBe(false);
  });
});
