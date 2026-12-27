import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./tab-bar-measure", () => ({
  NO_FIT: { overflow: false, hidden: [], order: [] },
  measureAndFit: () => ({
    overflow: true,
    hidden: ["b"],
    order: ["a", "b", "c", "m", "s", "wrapped"],
  }),
}));

import { Tab } from "../tab/index";
import TooltipProvider from "../tooltip/TooltipProvider.vue";
import TabBar from "./TabBar.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

function mountOverflow() {
  const onValueChange = vi.fn();
  const wrapper = mount(
    defineComponent({
      components: { TabBar, Tab, TooltipProvider },
      setup: () => ({ onValueChange }),
      template: `
        <TooltipProvider>
          <TabBar label="Pane tabs" value="a" :on-value-change="onValueChange">
            <Tab value="a" title="Alpha" source="app" />
            <Tab value="b" title="Beta" source="app" :unread="2" />
            <Tab value="c" title="Gamma" source="app" />
            <template #merged><Tab value="m" title="Merged" source="app" /></template>
            <template #squeezed><Tab value="s" title="Squeezed" source="app" /></template>
          </TabBar>
        </TooltipProvider>
      `,
    }),
    { attachTo: document.body },
  );
  return { wrapper, onValueChange };
}

describe("TabBar All tabs", () => {
  it("shows the overflow button, counts new in it, and lists the groups with dividers", async () => {
    const { wrapper, onValueChange } = mountOverflow();
    await nextTick();
    const overflow = wrapper.find("[data-tab-overflow]");
    expect(overflow.exists()).toBe(true);
    expect(overflow.attributes("aria-label")).toBe("All tabs (5), new in hidden tabs");
    expect(overflow.find("[data-tab-overflow-dot]").exists()).toBe(true);

    await overflow.trigger("keydown", { key: "Enter" });
    await nextTick();
    await nextTick();

    const content = document.body.querySelector("[role=menu]");
    expect(content?.textContent).toContain("3 tabs in this pane");
    expect(
      [...(content?.querySelectorAll("[role=menuitemradio]") ?? [])].map((n) =>
        n.textContent?.trim(),
      ),
    ).toEqual(["Alpha", "Beta2", "Gamma", "Merged", "Squeezed"]);
    expect(content?.querySelectorAll("[data-tab-overflow-divider]")).toHaveLength(2);

    const squeezed = [...(content?.querySelectorAll("[role=menuitemradio]") ?? [])].at(
      -1,
    ) as HTMLElement;
    squeezed.click();
    expect(onValueChange).toHaveBeenCalledWith("s");
    wrapper.unmount();
  });

  it("reacts when a tab is nested in a wrapper component", async () => {
    const WrappedTab = defineComponent({
      components: { Tab },
      props: { value: String, title: String },
      template: `<Tab :value="value" :title="title" source="app" />`,
    });
    const wrapper = mount(
      defineComponent({
        components: { TabBar, WrappedTab, TooltipProvider },
        template: `
          <TooltipProvider>
            <TabBar label="Pane tabs" value="wrapped" :on-value-change="() => {}">
              <WrappedTab value="wrapped" title="Wrapped" />
            </TabBar>
          </TooltipProvider>
        `,
      }),
      { attachTo: document.body },
    );
    await nextTick();
    expect(wrapper.find("[data-tab-overflow]").attributes("aria-label")).toContain("All tabs (1)");
    wrapper.unmount();
  });

  it("renders nested VNode arrays in overflow tab icons", async () => {
    const icon = [h("span", { "data-icon": "a" }, "A"), [[h("span", { "data-icon": "b" }, "B")]]];
    const wrapper = mount(
      defineComponent({
        components: { TabBar, Tab, TooltipProvider },
        setup: () => ({ icon }),
        template: `
          <TooltipProvider>
            <TabBar label="Pane tabs" value="a" :on-value-change="() => {}">
              <Tab value="a" title="Alpha" source="app" :icon="icon" />
            </TabBar>
          </TooltipProvider>
        `,
      }),
      { attachTo: document.body },
    );
    await nextTick();
    await wrapper.find("[data-tab-overflow]").trigger("keydown", { key: "Enter" });
    await nextTick();
    await nextTick();

    const item = document.body.querySelector("[role=menu] [role=menuitemradio]");
    expect(item?.querySelectorAll("[data-icon]")).toHaveLength(2);
    wrapper.unmount();
  });
});
