import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { TabsRoot } from "reka-ui";

import SortableTabsList from "./SortableTabsList.vue";
import SortableTabsTab from "./SortableTabsTab.vue";
import Tabs from "./Tabs.vue";

const tabs = ["a", "b", "c"];

function mountTabs() {
  return mount(
    {
      components: { TabsRoot, SortableTabsList, SortableTabsTab },
      setup: () => ({ tabs, selected: ref("a") }),
      template: `
        <TabsRoot :model-value="selected" @update:model-value="selected = $event">
          <SortableTabsList :value="tabs" aria-label="Sections" id="tabs-list" data-testid="list">
            <SortableTabsTab v-for="tab in tabs" :key="tab" :value="tab">{{ tab }}</SortableTabsTab>
          </SortableTabsList>
        </TabsRoot>
      `,
    },
    { attachTo: document.body },
  );
}

describe("SortableTabs", () => {
  it("renders the tabs", () => {
    const wrapper = mountTabs();
    expect(wrapper.findAll("[data-slot=tabs-tab]")).toHaveLength(3);
    expect(wrapper.find("[data-slot=tabs-list]").attributes("id")).toBe("tabs-list");
    expect(wrapper.find("[data-slot=tabs-list]").attributes("data-testid")).toBe("list");
    expect(wrapper.find("[data-slot=tabs-tab]").attributes("data-reorderable")).toBe("true");
    wrapper.unmount();
  });

  it("inherits the surrounding tabs placement", () => {
    const wrapper = mount({
      components: { Tabs, SortableTabsList, SortableTabsTab },
      setup: () => ({ tabs, selected: ref("a") }),
      template: `
        <Tabs placement="left" :model-value="selected" @update:model-value="selected = $event">
          <SortableTabsList :value="tabs">
            <SortableTabsTab v-for="tab in tabs" :key="tab" :value="tab">{{ tab }}</SortableTabsTab>
          </SortableTabsList>
        </Tabs>
      `,
    });
    expect(wrapper.find("[data-slot=tabs-list]").attributes("data-placement")).toBe("left");
    wrapper.unmount();
  });

  it("inherits the surrounding tabs variant", () => {
    const wrapper = mount({
      components: { Tabs, SortableTabsList, SortableTabsTab },
      setup: () => ({ tabs, selected: ref("a") }),
      template: `
        <Tabs variant="underline" :model-value="selected" @update:model-value="selected = $event">
          <SortableTabsList :value="tabs">
            <SortableTabsTab v-for="tab in tabs" :key="tab" :value="tab">{{ tab }}</SortableTabsTab>
          </SortableTabsList>
        </Tabs>
      `,
    });
    expect(wrapper.find("[data-slot=tabs-list]").attributes("data-variant")).toBe("underline");
    wrapper.unmount();
  });

  it("reorders with the keyboard and emits the new order", async () => {
    const wrapper = mountTabs();
    const first = wrapper.findAll("[data-slot=tabs-tab]")[0]!;

    await first.trigger("keydown", { code: "Space" });
    await first.trigger("keydown", { code: "ArrowRight" });
    await first.trigger("keydown", { code: "Space" });

    const list = wrapper.findComponent(SortableTabsList);
    expect(list.emitted("reorder")?.at(-1)).toEqual([["b", "a", "c"]]);
    wrapper.unmount();
  });

  it("tracks a changing tab value and stops sorting when disabled", async () => {
    const state = reactive({ first: "a", disabled: false });
    const wrapper = mount(
      {
        components: { TabsRoot, SortableTabsList, SortableTabsTab },
        setup: () => ({ state, order: computed(() => [state.first, "b"]) }),
        template: `
          <TabsRoot :model-value="state.first" @update:model-value="state.first = $event">
            <SortableTabsList :value="order">
              <SortableTabsTab :value="state.first" :disabled="state.disabled">First</SortableTabsTab>
              <SortableTabsTab value="b">B</SortableTabsTab>
            </SortableTabsList>
          </TabsRoot>
        `,
      },
      { attachTo: document.body },
    );
    state.first = "x";
    await nextTick();

    const first = wrapper.find("[data-slot=tabs-tab]");
    await first.trigger("keydown", { code: "Space" });
    await first.trigger("keydown", { code: "ArrowRight" });
    await first.trigger("keydown", { code: "Space" });
    expect(wrapper.findComponent(SortableTabsList).emitted("reorder")?.at(-1)).toEqual([
      ["b", "x"],
    ]);

    state.disabled = true;
    await nextTick();
    await first.trigger("keydown", { code: "Space" });
    await first.trigger("keydown", { code: "ArrowRight" });
    await first.trigger("keydown", { code: "Space" });
    expect(wrapper.findComponent(SortableTabsList).emitted("reorder")).toHaveLength(1);
    wrapper.unmount();
  });
});
