import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { computed, h, nextTick, provide, ref, shallowReactive } from "vue";

import { TOUCH_DRAG_HOLD_MS } from "../../lib/drag-constants";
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
  it("renders site security, a page title, an unread count, and sign-in affordances", () => {
    const wrapper = mountTab({
      source: "site",
      title: "example.com",
      pageTitle: "Example page",
      insecure: true,
      unread: 3,
      waitingSignIn: true,
      icon: h("span", { "data-icon": "custom" }, "I"),
    });

    expect(wrapper.find('[data-slot="tab"]').attributes("data-source")).toBe("site");
    expect(wrapper.find("[data-icon=custom]").text()).toBe("I");
    expect(wrapper.text()).toContain("Not secure");
    expect(wrapper.text()).toContain("Example page");
    expect(wrapper.find("[data-tab-count]").text()).toBe("3");
    expect(wrapper.find('[role="tab"]').attributes("aria-label")).toBe(
      "Example page, 3 new, waiting to sign in",
    );
    expect(wrapper.find('[role="tab"] svg[aria-hidden="true"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it("treats boolean icon values as empty without a component warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const wrapper = mountTab({ icon: true });
    expect(wrapper.find("[data-tab-icon]").text()).toBe("");
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
    wrapper.unmount();
  });

  it("uses a domain and dot for a site without a page title, and hides badges when pinned", () => {
    const wrapper = mountTab({
      source: "site",
      title: "example.com",
      unreadDot: true,
    });

    expect(wrapper.text()).toContain("example.com");
    expect(wrapper.find("[data-tab-dot]").exists()).toBe(true);
    wrapper.unmount();

    const pinned = mountTab({ pinned: true, unread: 4, icon: 7 });
    expect(pinned.find('[data-slot="tab"]').attributes("data-pinned")).toBeDefined();
    expect(pinned.text()).toContain("7");
    expect(pinned.find("[data-tab-dot]").exists()).toBe(false);
    expect(pinned.find("[data-tab-count]").exists()).toBe(false);
    expect(pinned.find("[data-tab-close]").exists()).toBe(false);
    pinned.unmount();
  });

  it("closes from the close button, Delete, Backspace, and a middle click exactly once each", async () => {
    const onClose = vi.fn();
    const wrapper = mountTab({ onClose });

    await wrapper.find("[data-tab-close]").trigger("click");
    await wrapper.find('[role="tab"]').trigger("keydown", { key: "Delete" });
    await wrapper.find('[role="tab"]').trigger("keydown", { key: "Backspace" });
    await wrapper
      .find('[data-slot="tab"]')
      .trigger("auxclick", { button: 1, bubbles: true, cancelable: true });
    expect(onClose.mock.calls).toEqual([["home"], ["home"], ["home"], ["home"]]);
    wrapper.unmount();

    const pinned = mountTab({ pinned: true, onClose });
    await pinned.find('[role="tab"]').trigger("keydown", { key: "Delete" });
    await pinned
      .find('[data-slot="tab"]')
      .trigger("auxclick", { button: 1, bubbles: true, cancelable: true });
    expect(onClose).toHaveBeenCalledTimes(4);
    pinned.unmount();
  });

  it("merges slide shifts with caller styles and forwards touch callbacks", async () => {
    const onTouchMove = vi.fn();
    const wrapper = mountTab({
      shift: 12,
      style: "color: rgb(1, 2, 3)",
      onTouchMove,
    });
    wrapper
      .find('[data-slot="tab"]')
      .element.dispatchEvent(new Event("touchmove", { bubbles: true }));
    await nextTick();

    const slot = wrapper.find('[data-slot="tab"]').element as HTMLElement;
    expect(slot.style.transform).toBe("translateX(12px)");
    expect(slot.style.color).toBe("rgb(1, 2, 3)");
    expect(onTouchMove).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it("opens a supplied context menu and delegates final focus when the menu moves it", async () => {
    const menuHandsFocus = vi.fn(() => true);
    const wrapper = mountTab({
      menu: h("div", { "data-testid": "tab-menu" }, "Actions"),
      menuHandsFocus,
    });
    await wrapper.find('[data-slot="tab"]').trigger("contextmenu", {
      clientX: 20,
      clientY: 30,
      bubbles: true,
      cancelable: true,
    });
    await nextTick();

    expect(document.body.querySelector('[data-testid="tab-menu"]')).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await vi.waitFor(() => expect(menuHandsFocus).toHaveBeenCalled());
    wrapper.unmount();
    document.body.replaceChildren();
  });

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

  it("opens its menu from the keyboard context-menu shortcut and moves focus next frame", async () => {
    const frame = vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
    const wrapper = mountTab({
      menu: h("div", { "data-testid": "keyboard-menu", role: "menuitem" }, "Actions"),
    });
    const event = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "F10",
      shiftKey: true,
    });

    wrapper.find("[role='tab']").element.dispatchEvent(event);
    await nextTick();
    await Promise.resolve();
    await nextTick();

    expect(event.defaultPrevented).toBe(true);
    expect(document.body.querySelector('[data-testid="keyboard-menu"]')).not.toBeNull();
    expect(frame).toHaveBeenCalled();
    wrapper.unmount();
    frame.mockRestore();
    document.body.replaceChildren();
  });

  it("opens its menu after a stationary touch hold and on lift", async () => {
    const wrapper = mountTab({
      menu: h("div", { "data-testid": "touch-menu", role: "menuitem" }, "Actions"),
    });
    const slot = wrapper.find("[data-slot='tab']");
    const touch = (clientX = 10, clientY = 10) => [{ clientX, clientY }] as unknown as TouchList;

    await slot.trigger("touchstart", { touches: touch() });
    await new Promise((resolve) => setTimeout(resolve, TOUCH_DRAG_HOLD_MS + 20));
    await slot.trigger("touchend", { touches: touch() });

    expect(document.body.querySelector('[data-testid="touch-menu"]')).not.toBeNull();
    wrapper.unmount();
    document.body.replaceChildren();
  });

  it("cancels the open after touch movement or touch cancellation", async () => {
    const wrapper = mountTab({
      menu: h("div", { "data-testid": "cancelled-menu", role: "menuitem" }, "Actions"),
    });
    const slot = wrapper.find("[data-slot='tab']");
    await slot.trigger("touchstart", {
      touches: [{ clientX: 10, clientY: 10 }] as unknown as TouchList,
    });
    await slot.trigger("touchmove", {
      touches: [{ clientX: 50, clientY: 10 }] as unknown as TouchList,
    });
    await new Promise((resolve) => setTimeout(resolve, TOUCH_DRAG_HOLD_MS + 20));
    await slot.trigger("touchend", { touches: [] as unknown as TouchList });

    expect(document.body.querySelector('[data-testid="cancelled-menu"]')).toBeNull();

    await slot.trigger("touchstart", {
      touches: [{ clientX: 10, clientY: 10 }] as unknown as TouchList,
    });
    await slot.trigger("touchcancel");
    await new Promise((resolve) => setTimeout(resolve, TOUCH_DRAG_HOLD_MS + 20));
    await slot.trigger("touchend", { touches: [] as unknown as TouchList });

    expect(document.body.querySelector('[data-testid="cancelled-menu"]')).toBeNull();
    wrapper.unmount();
    document.body.replaceChildren();
  });
});
