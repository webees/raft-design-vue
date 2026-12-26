import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Tabs from "./Tabs.vue";
import TabsList from "./TabsList.vue";
import TabsPanel from "./TabsPanel.vue";
import TabsTab from "./TabsTab.vue";

describe("Tabs", () => {
  const Harness = defineComponent({
    components: { Tabs, TabsList, TabsTab, TabsPanel },
    setup: () => ({ value: ref("overview") }),
    template: `
      <Tabs v-model="value" aria-label="Project sections">
        <TabsList aria-label="Project sections">
          <TabsTab value="overview">Overview</TabsTab>
          <TabsTab value="activity">Activity</TabsTab>
        </TabsList>
        <TabsPanel value="overview">Overview panel</TabsPanel>
        <TabsPanel value="activity">Activity panel</TabsPanel>
      </Tabs>
    `,
  });

  it("renders tabs and only the active panel", () => {
    const wrapper = mount(Harness);
    expect(wrapper.find("[data-slot='tabs']").attributes("data-orientation")).toBe("horizontal");
    expect(wrapper.findAll("[data-slot='tabs-tab']")).toHaveLength(2);
    expect(wrapper.text()).toContain("Overview panel");
    expect(wrapper.text()).not.toContain("Activity panel");
  });

  it("moves the active marker with the model", async () => {
    const wrapper = mount(Harness);
    const tabs = wrapper.findAll("[data-slot='tabs-tab']");
    expect(tabs[0]?.attributes("data-active")).toBe("");
    await tabs[1]?.trigger("mousedown");
    expect(wrapper.vm.value).toBe("activity");
    expect(wrapper.text()).toContain("Activity panel");
  });

  it("reacts to root variant changes and restores Reka ids when explicit attrs disappear", async () => {
    const ReactiveHarness = defineComponent({
      components: { Tabs, TabsList, TabsTab, TabsPanel },
      setup: () => {
        const state = reactive({
          variant: "default" as "default" | "underline",
          tabId: "custom-tab" as string | undefined,
          describedBy: "tab-note" as string | undefined,
        });
        return { state };
      },
      template: `
        <Tabs :variant="state.variant">
          <TabsList>
            <TabsTab
              value="overview"
              :id="state.tabId"
              :aria-describedby="state.describedBy"
            >Overview</TabsTab>
            <TabsTab value="activity">Activity</TabsTab>
          </TabsList>
          <TabsPanel value="overview">Overview panel</TabsPanel>
        </Tabs>
      `,
    });
    const wrapper = mount(ReactiveHarness);
    const first = () => wrapper.find("[data-slot=tabs-tab]");
    expect(wrapper.find("[data-slot=tabs-list]").attributes("data-variant")).toBe("default");
    expect(first().attributes("id")).toBe("custom-tab");
    expect(first().attributes("aria-describedby")).toBe("tab-note");

    wrapper.vm.state.variant = "underline";
    wrapper.vm.state.tabId = undefined;
    wrapper.vm.state.describedBy = undefined;
    await nextTick();

    expect(wrapper.find("[data-slot=tabs-list]").attributes("data-variant")).toBe("underline");
    expect(first().attributes("id")).toMatch(/-trigger-overview$/);
    expect(first().attributes("aria-describedby")).toBeUndefined();
  });

  it("accepts a list-level variant and caller slot overrides", () => {
    const wrapper = mount({
      components: { Tabs, TabsList, TabsTab },
      template: `
        <Tabs data-slot="custom-tabs">
          <TabsList variant="underline" data-slot="custom-list">
            <TabsTab value="a" data-slot="custom-tab">A</TabsTab>
          </TabsList>
        </Tabs>
      `,
    });
    expect(wrapper.find("[data-slot=custom-tabs]").exists()).toBe(true);
    expect(wrapper.find("[data-slot=custom-list]").attributes("data-variant")).toBe("underline");
    expect(wrapper.find("[data-slot=custom-tab]").exists()).toBe(true);
  });

  it("links a tab to a panel mounted after the tab", async () => {
    const LatePanel = defineComponent({
      components: { Tabs, TabsList, TabsTab, TabsPanel },
      setup: () => ({ show: ref(false) }),
      template: `
        <Tabs model-value="overview">
          <TabsList>
            <TabsTab value="overview">Overview</TabsTab>
          </TabsList>
          <TabsPanel v-if="show" value="overview">Overview panel</TabsPanel>
        </Tabs>
      `,
    });
    const wrapper = mount(LatePanel);
    const tab = wrapper.find("[data-slot=tabs-tab]");
    expect(tab.attributes("aria-controls")).toBeUndefined();

    wrapper.vm.show = true;
    await nextTick();
    await nextTick();

    expect(tab.attributes("aria-controls")).toBe(
      wrapper.find("[data-slot=tabs-panel]").attributes("id"),
    );
  });
});
