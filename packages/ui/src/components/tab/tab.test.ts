import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { computed, nextTick, provide, ref, shallowReactive } from "vue";

import { Tabs, TabsList } from "../tabs/index";
import { tabBarKey, type TabBarItem } from "../tab-bar/tab-bar-context";
import Tab from "./Tab.vue";
import { DEFAULT_TAB_MESSAGES, splitTabReference, tabAccessibleName } from "./tab-utils";

function mountTab(props: Record<string, unknown>, attrs: Record<string, unknown> = {}) {
  return mount(
    defineComponent({
      components: { Tabs, TabsList, Tab },
      setup: () => ({
        tabProps: { value: "home", title: "Home", source: "app", ...props, ...attrs },
      }),
      template: `
        <Tabs model-value="home">
          <TabsList aria-label="Tabs">
            <Tab v-bind="tabProps" />
          </TabsList>
        </Tabs>
      `,
    }),
  );
}

describe("tab helpers", () => {
  it("splits a task reference into its place and number", () => {
    expect(splitTabReference("PROJ:#42")).toEqual(["PROJ:", "#42"]);
    expect(splitTabReference("#42")).toEqual(["", "#42"]);
  });

  it("makes the accessible name from what the tab shows and its states", () => {
    expect(tabAccessibleName({ title: "Home", source: "app" })).toBe("Home");
    expect(
      tabAccessibleName(
        {
          title: "Example",
          source: "site",
          prefix: "PROJ:#42",
          pageTitle: "Example page",
          pinned: true,
          unread: 3,
        },
        { pinned: "pin", unread: (n) => `${n} unread` },
      ),
    ).toBe("Example page, pin, 3 unread");
    expect(DEFAULT_TAB_MESSAGES.notSecure).toBe("Not secure");
  });
});

describe("Tab", () => {
  it("keeps the wrapped-tab registry current and clears the old key", async () => {
    const registry = shallowReactive(new Map<string, TabBarItem>());
    const value = ref("home");
    const title = ref("Home");
    mount(
      defineComponent({
        setup() {
          provide(
            tabBarKey,
            computed(() => ({ value: value.value, density: "regular" as const, registry })),
          );
          return () =>
            h(
              Tabs,
              { modelValue: value.value },
              {
                default: () =>
                  h(
                    TabsList,
                    { "aria-label": "Tabs" },
                    {
                      default: () =>
                        h(Tab, {
                          value: value.value,
                          title: title.value,
                          source: "app",
                        }),
                    },
                  ),
              },
            );
        },
      }),
    );
    await nextTick();
    expect(registry.get("home")?.label).toBe("Home");

    title.value = "Inbox";
    await nextTick();
    expect(registry.get("home")?.label).toBe("Inbox");

    value.value = "inbox";
    await nextTick();
    expect(registry.has("home")).toBe(false);
    expect(registry.get("inbox")?.label).toBe("Inbox");
  });

  it("renders the wrapper and the role=tab button with its name", () => {
    const wrapper = mountTab({ icon: undefined, prefix: "PROJ:#42" });
    const slot = wrapper.find("[data-slot='tab']");
    expect(slot.attributes("data-tab-value")).toBe("home");
    expect(slot.attributes("data-source")).toBe("app");
    const tab = wrapper.find("[role='tab']");
    expect(tab.attributes("aria-label")).toBe("PROJ:#42 Home");
    expect(tab.attributes("title")).toBe("PROJ:#42 Home");
    expect(tab.text()).toContain("PROJ:#");
    expect(tab.text()).toContain("#42");
    expect(tab.text()).toContain("Home");
  });

  it("puts id and aria links on the tab button and the rest on the wrapper", () => {
    const wrapper = mountTab({ id: "tab-home", ariaControls: "panel-home" });
    const slot = wrapper.find("[data-slot='tab']");
    const tab = wrapper.find("[role='tab']");
    expect(tab.attributes("id")).toBe("tab-home");
    expect(tab.attributes("aria-controls")).toBe("panel-home");
    expect(slot.attributes("id")).toBeUndefined();
  });

  it("closes from the × button and from Delete", async () => {
    const onClose = vi.fn();
    const wrapper = mountTab({ onClose });
    const close = wrapper.find("[data-tab-close]");
    expect(close.exists()).toBe(true);
    await close.trigger("click");
    expect(onClose).toHaveBeenCalledWith("home");
    await wrapper.find("[role='tab']").trigger("keydown", { key: "Delete" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("closes on a middle click and does not close a pinned tab", async () => {
    const onClose = vi.fn();
    const wrapper = mountTab({ onClose });
    await wrapper.find("[data-slot='tab']").trigger("auxclick", { button: 1 });
    expect(onClose).toHaveBeenCalledWith("home");
    const pinned = mountTab({ onClose, pinned: true, value: "pinned" });
    expect(pinned.find("[data-tab-close]").exists()).toBe(false);
  });

  it("names a site tab by its page title, or by its domain before it has one", () => {
    const site = mountTab({ source: "site", title: "example.com", pageTitle: "" });
    expect(site.find("[role='tab']").attributes("aria-label")).toBe("example.com");
    const titled = mountTab({ source: "site", title: "example.com", pageTitle: "Example" });
    expect(titled.find("[role='tab']").attributes("aria-label")).toBe("Example");
    expect(titled.find("[data-slot='site-domain']").exists()).toBe(false);
  });
});
