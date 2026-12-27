import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { Fragment, h, nextTick, type PropType, type VNode } from "vue";

import { Tab } from "../tab/index";
import TooltipProvider from "../tooltip/TooltipProvider.vue";
import TabBar from "./TabBar.vue";
import { createFitGuard, fitBar, fitSqueezedTabs, fitTabs, tabCap, waterLevel } from "./fit-tabs";
import { DEFAULT_TAB_BAR_MESSAGES, listedTabs, tabItems } from "./tab-bar";
import type { TabBarItem } from "./tab-bar-context";

const tab = (value: string, extra: Record<string, unknown> = {}) =>
  h(Tab, { value, title: value, source: "app", ...extra });

describe("fit-tabs", () => {
  it("caps a tab at its widest: 200px, or 120px for a title-only tab", () => {
    expect(tabCap({})).toBe(200);
    expect(tabCap({ titleOnly: true })).toBe(120);
  });

  it("gives way evenly from the longest tabs and never below their least", () => {
    expect(waterLevel([200, 200], [80, 80], 240)).toBe(120);
    expect(waterLevel([100, 200], [80, 80], 300)).toBe(Infinity);
  });

  it("keeps every tab when they fit at their least", () => {
    expect(
      fitTabs({
        tabs: [{ natural: 200 }, { natural: 200 }],
        room: 196,
        gap: 4,
        reserve: 0,
        overflowShown: false,
      }),
    ).toEqual({ overflow: false, widths: [96, 96], hidden: [] });
  });

  it("shows All tabs only when the tabs can't all stay readable, hiding the last ones", () => {
    const fit = fitTabs({
      tabs: [{ natural: 200 }, { natural: 200 }, { natural: 200 }],
      room: 100,
      gap: 4,
      reserve: 40,
      overflowShown: false,
    });
    expect(fit.overflow).toBe(true);
    expect(fit.hidden).toEqual([1, 2]);
  });

  it("fits squeezed tabs after the bar's own, hiding the last whole", () => {
    expect(fitSqueezedTabs({ natural: [100, 100], room: 150, gap: 10 })).toEqual({
      widths: [65, 65],
      hidden: [],
    });
    expect(fitSqueezedTabs({ natural: [100, 100], room: 100, gap: 30 })).toEqual({
      widths: [70, null],
      hidden: [1],
    });
  });

  it("drops a squeezed tab's room from the own fit when All tabs is needed for them", () => {
    const bar = fitBar({
      tabs: [{ natural: 120 }, { natural: 120 }],
      squeezed: [100],
      room: 210,
      gap: 10,
      reserve: 60,
      overflowShown: false,
    });
    expect(bar.overflow).toBe(true);
    expect(bar.own.hidden).toEqual([1]);
    expect(bar.squeezed.hidden).toEqual([0]);
  });

  it("guards against a fit that keeps switching", () => {
    const guard = createFitGuard(2, 1000);
    expect(guard.change(0)).toBe(false);
    expect(guard.change(10)).toBe(false);
    expect(guard.change(20)).toBe(true);
    expect(guard.tripped).toBe(true);
    expect(guard.holding(500)).toBe(true);
    expect(guard.holding(2000)).toBe(false);
    expect(guard.change(3000)).toBe(false);
  });
});

describe("tab items", () => {
  it("collects each Tab's line through fragments, with its group", () => {
    const items = tabItems([
      tab("a", { title: "Alpha" }),
      [h(Fragment, null, [[tab("b", { title: "Beta", unread: 2 })]])] as unknown as VNode[],
    ]);
    expect(items.map((item) => [item.value, item.label, item.unread])).toEqual([
      ["a", "Alpha", undefined],
      ["b", "Beta", 2],
    ]);
    const squeezed = tabItems([tab("c")], "squeezed");
    expect(squeezed[0]?.squeezed).toBe(true);
  });

  it("skips non-vnodes, non-array fragments and props without a string value or title", () => {
    const items = tabItems(
      [
        "text" as unknown as VNode,
        h(Fragment, null, "text" as unknown as VNode[]),
        h("div"),
        h("div", { value: 1, title: "Alpha" }),
        h("div", { value: "a", title: 2 }),
        h("div", { value: "b", title: "Beta", prefix: 3, source: "site", pageTitle: "Page" }),
      ],
      "merged",
    );
    expect(items.map((item) => [item.value, item.label, item.merged])).toEqual([
      ["b", "Page", true],
    ]);
    expect(tabItems(undefined)).toEqual([]);
  });

  it("keeps the measured order and falls back to the registry for wrapped tabs", () => {
    const registry = new Map<string, TabBarItem>([
      ["wrapped", { value: "wrapped", label: "Wrapped", icon: "icon" }],
    ]);
    const children: TabBarItem[] = [{ value: "a", label: "Alpha" }];
    expect(listedTabs(children, registry, ["wrapped", "a"])).toEqual([
      { value: "wrapped", label: "Wrapped", icon: "icon" },
      { value: "a", label: "Alpha" },
    ]);
    expect(listedTabs(children, registry, [])).toBe(children);
  });

  it("skips unknown and duplicate registry entries while keeping unlisted children", () => {
    const shared: TabBarItem = { value: "wrapped", label: "Wrapped" };
    const registry = new Map<string, TabBarItem>([
      ["w1", shared],
      ["w2", shared],
    ]);
    const children: TabBarItem[] = [
      { value: "a", label: "Alpha" },
      { value: "b", label: "Beta" },
    ];
    expect(
      listedTabs(children, registry, ["w1", "missing", "w2", "a"]).map((item) => item.value),
    ).toEqual(["wrapped", "a", "b"]);
  });

  it("formats the hidden-new tooltip in both states", () => {
    expect(DEFAULT_TAB_BAR_MESSAGES.allTabsTooltip({ hiddenNew: false })).toBe("All tabs");
    expect(DEFAULT_TAB_BAR_MESSAGES.allTabsTooltip({ hiddenNew: true })).toBe(
      "All tabs: new in hidden tabs",
    );
    expect(DEFAULT_TAB_BAR_MESSAGES.allTabsName({ count: 2, hiddenNew: false })).toBe(
      "All tabs (2)",
    );
  });
});

describe("TabBar", () => {
  const Harness = defineComponent({
    components: { TabBar, Tab, TooltipProvider },
    props: {
      onValueChange: { type: Function, default: () => {} },
      onNewTab: Function,
      onToggleMaximize: Function,
      maximized: Boolean,
    },
    template: `
      <TooltipProvider>
        <TabBar
          label="Pane tabs"
          value="a"
          :on-value-change="onValueChange"
          :on-new-tab="onNewTab"
          :maximized="maximized"
          :on-toggle-maximize="onToggleMaximize"
        >
          <Tab value="a" title="Alpha" source="app" />
          <Tab value="b" title="Beta" source="app" />
        </TabBar>
      </TooltipProvider>
    `,
  });

  it("is a tab list named by its label, holding its tabs", () => {
    const wrapper = mount(Harness);
    const bar = wrapper.find("[data-slot='tab-bar']");
    expect(bar.exists()).toBe(true);
    const list = wrapper.find("[data-slot='tabs-list']");
    expect(list.attributes("aria-label")).toBe("Pane tabs");
    expect(wrapper.findAll("[data-slot='tab']")).toHaveLength(2);
    expect(wrapper.find("[data-slot='tab'][data-front]").attributes("data-tab-value")).toBe("a");
  });

  it("ends with + and Maximize only when their handlers are given", () => {
    const bare = mount(Harness);
    expect(bare.find('[aria-label="New tab"]').exists()).toBe(false);
    expect(bare.find('[aria-label="Maximize"]').exists()).toBe(false);
    const full = mount(Harness, {
      props: { onValueChange: () => {}, onNewTab: () => {}, onToggleMaximize: () => {} },
    });
    expect(full.find('[aria-label="New tab"]').exists()).toBe(true);
    expect(full.find('[aria-label="Maximize"]').exists()).toBe(true);
    const maximized = mount(Harness, {
      props: { onToggleMaximize: () => {}, maximized: true },
    });
    const restore = maximized.find('[aria-label="Restore"]');
    expect(restore.exists()).toBe(true);
    expect(restore.attributes("aria-pressed")).toBe("true");
  });

  it("tells the app when another tab is chosen", async () => {
    const onValueChange = vi.fn();
    const wrapper = mount(Harness, { props: { onValueChange } });
    await wrapper.findAll("[data-slot='tabs-tab']")[1]!.trigger("mousedown");
    expect(onValueChange).toHaveBeenCalledWith("b");
  });

  it("marks a compact bar", () => {
    const wrapper = mount(TabBar, {
      props: { label: "Pane tabs", value: "a", density: "compact", onValueChange: vi.fn() },
      slots: { default: () => [tab("a")] },
    });
    expect(wrapper.find("[data-slot='tab-bar']").attributes("data-density")).toBe("compact");
    expect(wrapper.find("[data-slot='tab']").attributes("data-fit")).toBe("title");
  });

  it("defaults an unset density to regular", () => {
    const wrapper = mount(TabBar, {
      props: { label: "Pane tabs", value: "a", onValueChange: vi.fn() },
      slots: { default: () => [tab("a")] },
    });
    expect(wrapper.find("[data-slot='tab-bar']").attributes("data-density")).toBe("regular");
  });

  it("runs tab actions and forwards empty-area double clicks", async () => {
    const onNewTab = vi.fn();
    const onToggleMaximize = vi.fn();
    const onEmptyDoubleClick = vi.fn();
    const wrapper = mount({
      components: { TabBar, Tab, TooltipProvider },
      setup() {
        return { onEmptyDoubleClick, onNewTab, onToggleMaximize };
      },
      template: `
        <TooltipProvider>
          <TabBar
            label="Pane tabs"
            value="a"
            :on-value-change="() => {}"
            :on-new-tab="onNewTab"
            :on-toggle-maximize="onToggleMaximize"
            :on-empty-double-click="onEmptyDoubleClick"
          >
            <Tab value="a" title="Alpha" source="app" />
            <Tab value="b" title="Beta" source="app" />
          </TabBar>
        </TooltipProvider>
      `,
    });
    await nextTick();
    await wrapper.get('[aria-label="New tab"]').trigger("click");
    await wrapper.get('[aria-label="Maximize"]').trigger("click");
    expect(onNewTab).toHaveBeenCalledOnce();
    expect(onToggleMaximize).toHaveBeenCalledOnce();

    await wrapper.get("[data-slot=tab-bar]").trigger("dblclick");
    expect(onEmptyDoubleClick).toHaveBeenCalledOnce();
    await wrapper.get("[data-slot=tab]").trigger("dblclick");
    expect(onEmptyDoubleClick).toHaveBeenCalledOnce();
  });

  it("positions the drop line for own, merged, hidden and empty bars", async () => {
    const LineHost = defineComponent({
      components: { TabBar, Tab, TooltipProvider },
      props: {
        insertAt: { type: Number as PropType<number | null>, default: 0 },
        mergedInsertAt: { type: Number as PropType<number | null>, default: null },
      },
      template: `
        <TooltipProvider>
          <TabBar
            label="Pane tabs"
            value="a"
            :on-value-change="() => {}"
            :insert-at="insertAt"
            :merged-insert-at="mergedInsertAt"
          >
            <Tab value="a" title="Alpha" source="app" />
            <Tab value="b" title="Beta" source="app" />
            <template #merged><Tab value="m" title="Merged" source="app" /></template>
            <template #squeezed>
              <Tab value="s" title="Squeezed" source="app" :squeezed="true" />
            </template>
          </TabBar>
        </TooltipProvider>
      `,
    });
    const wrapper = mount(LineHost);
    await nextTick();
    const area = wrapper.get("[data-slot=tab-bar-tabs]").element as HTMLElement;
    Object.defineProperty(area, "scrollLeft", { configurable: true, value: 10 });
    Object.defineProperty(area, "clientWidth", { configurable: true, value: 1000 });
    const tabs = wrapper.findAll("[data-slot=tab]").map((item) => item.element as HTMLElement);
    const setMetrics = (element: HTMLElement, left: number, width: number) => {
      Object.defineProperty(element, "offsetLeft", { configurable: true, value: left });
      Object.defineProperty(element, "offsetWidth", { configurable: true, value: width });
    };
    setMetrics(tabs[0]!, 100, 60);
    setMetrics(tabs[1]!, 200, 80);
    setMetrics(tabs[2]!, 300, 70);
    setMetrics(tabs[3]!, 400, 50);
    expect(
      tabs.map((element) => [
        element.getAttribute("data-tab-value"),
        element.hasAttribute("data-merged"),
        element.hasAttribute("data-squeezed"),
      ]),
    ).toEqual([
      ["a", false, false],
      ["b", false, false],
      ["m", true, false],
      ["s", false, true],
    ]);
    expect(tabs.map((element) => element.offsetLeft)).toEqual([100, 200, 300, 400]);

    await wrapper.setProps({ insertAt: 1 });
    expect(wrapper.getComponent(TabBar).props("insertAt")).toBe(1);
    expect(
      [...area.querySelectorAll<HTMLElement>("[data-slot=tab]")].map((element) => ({
        left: element.offsetLeft,
        merged: element.hasAttribute("data-merged"),
      })),
    ).toEqual([
      { left: 100, merged: false },
      { left: 200, merged: false },
      { left: 300, merged: true },
      { left: 400, merged: false },
    ]);
    expect(
      [...area.querySelectorAll<HTMLElement>("[data-slot=tab]")]
        .filter((slot) => slot.dataset.squeezed === undefined && slot.style.display !== "none")
        .filter((slot) => (slot.dataset.merged !== undefined) === false)
        .map((slot) => slot.dataset.tabValue),
    ).toEqual(["a", "b"]);
    expect(wrapper.get("[data-slot=tab-drop-line]").attributes("style")).toBe("left: 203px;");

    await wrapper.setProps({ insertAt: 2 });
    expect(wrapper.get("[data-slot=tab-drop-line]").attributes("style")).toBe("left: 284px;");

    await wrapper.setProps({ mergedInsertAt: 0, insertAt: null });
    expect(wrapper.get("[data-slot=tab-drop-line]").attributes("style")).toBe("left: 303px;");
    await wrapper.setProps({ mergedInsertAt: 2 });
    expect(wrapper.get("[data-slot=tab-drop-line]").attributes("style")).toBe("left: 374px;");

    await wrapper.setProps({ mergedInsertAt: null });
    expect(wrapper.find("[data-slot=tab-drop-line]").exists()).toBe(false);
  });

  it("places a merged-only drop after the last own tab, or at the start when empty", async () => {
    const DropHost = defineComponent({
      components: { TabBar, Tab, TooltipProvider },
      props: {
        mergedInsertAt: { type: Number, default: 0 },
        withTabs: { type: Boolean, default: true },
      },
      template: `
        <TooltipProvider>
          <TabBar
            label="Pane tabs"
            value="a"
            :on-value-change="() => {}"
            :merged-insert-at="mergedInsertAt"
          >
            <template v-if="withTabs">
              <Tab value="a" title="Alpha" source="app" />
              <Tab value="b" title="Beta" source="app" />
            </template>
          </TabBar>
        </TooltipProvider>
      `,
    });
    const withOwn = mount(DropHost, { props: { mergedInsertAt: 0 } });
    await nextTick();
    Object.defineProperty(withOwn.get("[data-slot=tab-bar-tabs]").element, "clientWidth", {
      configurable: true,
      value: 1000,
    });
    const ownTabs = withOwn.findAll("[data-slot=tab]").map((item) => item.element as HTMLElement);
    Object.defineProperty(ownTabs[1]!, "offsetLeft", { configurable: true, value: 180 });
    Object.defineProperty(ownTabs[1]!, "offsetWidth", { configurable: true, value: 60 });
    await withOwn.setProps({ mergedInsertAt: 1 });
    await nextTick();
    expect(withOwn.get("[data-slot=tab-drop-line]").attributes("style")).toBe("left: 254px;");

    const empty = mount(DropHost, { props: { mergedInsertAt: 0, withTabs: false } });
    await nextTick();
    expect(empty.get("[data-slot=tab-drop-line]").attributes("style")).toBe("left: 8px;");
    withOwn.unmount();
    empty.unmount();
  });
});

describe("tab bar messages", () => {
  it("has English defaults", () => {
    expect(DEFAULT_TAB_BAR_MESSAGES.allTabs).toBe("All tabs");
    expect(DEFAULT_TAB_BAR_MESSAGES.allTabsName({ count: 2, hiddenNew: true })).toContain("2");
  });
});
