import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";

import {
  AppShellMainSlot,
  AppShellPanelSlot,
  AppShellRailSlot,
  AppShellRoot,
  AppShellSidebarSlot,
  AppShellSidebarTrigger,
} from ".";

const originalResizeObserver = globalThis.ResizeObserver;

afterEach(() => {
  globalThis.ResizeObserver = originalResizeObserver;
});

const Example = defineComponent({
  props: {
    collapsible: { type: Boolean, default: true },
  },
  setup(props) {
    const open = ref(true);
    return { open, props };
  },
  render() {
    return h(
      AppShellRoot,
      {
        sidebarCollapsible: this.props.collapsible,
        sidebarOpen: this.open,
        onSidebarOpenChange: (next: boolean) => {
          this.open = next;
        },
      },
      {
        default: () => [
          h(AppShellRailSlot, () => "Rail"),
          h(AppShellSidebarSlot, () => [
            h(AppShellSidebarTrigger, () => "Toggle"),
            h("span", "Sidebar"),
          ]),
          h(AppShellMainSlot, () => "Main"),
          h(AppShellPanelSlot, () => "Panel"),
        ],
      },
    );
  },
});

describe("AppShell", () => {
  it("renders slots and exposes the expanded state", () => {
    const wrapper = mount(Example);
    expect(wrapper.find('[data-slot="app-shell-rail-slot"]').text()).toBe("Rail");
    expect(wrapper.find('[data-slot="app-shell-main-slot"]').text()).toBe("Main");
    expect(wrapper.find('[data-slot="app-shell-root"]').attributes("data-state")).toBe("expanded");
  });

  it("toggles the sidebar from the trigger and links aria-controls", async () => {
    const wrapper = mount(Example);
    const trigger = wrapper.find('[aria-label="Collapse sidebar"]');
    const sidebar = wrapper.find('[data-slot="app-shell-sidebar-slot"]');

    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(trigger.attributes("aria-controls")).toBe(sidebar.attributes("id"));

    await trigger.trigger("click");

    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(sidebar.attributes("inert")).toBeDefined();
    expect(wrapper.find('[data-slot="app-shell-root"]').attributes("data-state")).toBe("collapsed");
  });

  it("renders no trigger when the sidebar is not collapsible", () => {
    const wrapper = mount(Example, { props: { collapsible: false } });
    expect(wrapper.find('[data-slot="app-shell-sidebar-trigger"]').exists()).toBe(false);
    expect(wrapper.find('[data-slot="app-shell-root"]').attributes("data-state")).toBeUndefined();
  });

  it("reacts when sidebarCollapsible changes after mount", async () => {
    const wrapper = mount(Example, { props: { collapsible: false } });
    await wrapper.setProps({ collapsible: true });
    expect(wrapper.find('[data-slot="app-shell-sidebar-trigger"]').exists()).toBe(true);
    expect(wrapper.find('[data-slot="app-shell-root"]').attributes("data-state")).toBe("expanded");
  });

  it("rebinds the sidebar ResizeObserver when its element changes", async () => {
    const observers: {
      disconnected: boolean;
      targets: Element[];
    }[] = [];
    class FakeResizeObserver {
      disconnected = false;
      targets: Element[] = [];
      constructor(_callback: ResizeObserverCallback) {
        observers.push(this);
      }
      observe(target: Element) {
        this.targets.push(target);
      }
      unobserve(_target: Element) {}
      disconnect() {
        this.disconnected = true;
      }
    }
    globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;

    const Host = defineComponent({
      props: {
        asChild: Boolean,
        tag: { type: String, default: "aside" },
      },
      setup(props) {
        return () =>
          h(
            AppShellRoot,
            { sidebarCollapsible: true },
            {
              default: () =>
                props.asChild
                  ? h(AppShellSidebarSlot, { asChild: true }, { default: () => h(props.tag) })
                  : h(AppShellSidebarSlot, { as: props.tag }),
            },
          );
      },
    });
    const wrapper = mount(Host);
    await nextTick();

    expect(observers).toHaveLength(1);
    const first = observers[0]!;
    expect(first.targets[0]!.tagName).toBe("ASIDE");
    expect(first.disconnected).toBe(false);

    await wrapper.setProps({ tag: "section" });
    await nextTick();

    expect(observers).toHaveLength(2);
    expect(first.disconnected).toBe(true);
    const second = observers[1]!;
    expect(second.targets[0]!.tagName).toBe("SECTION");

    await wrapper.setProps({ asChild: true, tag: "article" });
    await nextTick();

    expect(observers).toHaveLength(3);
    expect(second.disconnected).toBe(true);
    const third = observers[2]!;
    expect(third.targets[0]!.tagName).toBe("ARTICLE");

    wrapper.unmount();
    expect(third.disconnected).toBe(true);
  });

  it("lets callers override decorative slot markers", () => {
    const wrapper = mount(AppShellRoot, {
      attrs: { "data-slot": "custom-shell", "data-state": "custom" },
      slots: {
        default: () =>
          h(AppShellMainSlot, {
            "data-slot": "custom-main",
            "aria-label": "Workspace",
          }),
      },
    });
    expect(wrapper.attributes("data-slot")).toBe("custom-shell");
    expect(wrapper.attributes("data-state")).toBe("custom");
    const main = wrapper.get('[data-slot="custom-main"]');
    expect(main.attributes("aria-label")).toBe("Workspace");
  });
});
