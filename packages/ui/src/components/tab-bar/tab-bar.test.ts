import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { Fragment, h } from "vue";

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
      h(Fragment, null, [tab("b", { title: "Beta", unread: 2 })]),
    ]);
    expect(items.map((item) => [item.value, item.label, item.unread])).toEqual([
      ["a", "Alpha", undefined],
      ["b", "Beta", 2],
    ]);
    const squeezed = tabItems([tab("c")], "squeezed");
    expect(squeezed[0]?.squeezed).toBe(true);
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
});

describe("TabBar", () => {
  const Harness = defineComponent({
    components: { TabBar, Tab, TooltipProvider },
    props: {
      onValueChange: Function,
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
});

describe("tab bar messages", () => {
  it("has English defaults", () => {
    expect(DEFAULT_TAB_BAR_MESSAGES.allTabs).toBe("All tabs");
    expect(DEFAULT_TAB_BAR_MESSAGES.allTabsName({ count: 2, hiddenNew: true })).toContain("2");
  });
});
