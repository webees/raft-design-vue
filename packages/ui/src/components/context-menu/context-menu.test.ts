import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuFooter,
  ContextMenuItem,
  ContextMenuItemLabel,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from ".";
import { useContextMenuPoint } from "./context-menu-point";

const Example = defineComponent({
  render() {
    return h(ContextMenu, () => [h(ContextMenuTrigger, () => "Right-click me")]);
  },
});

const ContentExample = defineComponent({
  render() {
    return h(ContextMenu, { modal: false }, () => [
      h(ContextMenuTrigger, () => "Right-click me"),
      h(ContextMenuContent, { forceMount: true }, () => [
        h(ContextMenuLabel, () => "Actions"),
        h(ContextMenuItem, () => [
          h(ContextMenuItemLabel, () => "Open"),
          h(ContextMenuShortcut, () => "↵"),
        ]),
        h(ContextMenuSeparator),
        h(ContextMenuFooter, () => "raft.build"),
      ]),
    ]);
  },
});

describe("ContextMenu", () => {
  it("renders the trigger", () => {
    const wrapper = mount(Example);
    expect(wrapper.find('[data-slot="context-menu-trigger"]').text()).toBe("Right-click me");
  });

  it("renders the full menu surface when forced", () => {
    const wrapper = mount(ContentExample, { attachTo: document.body });
    const content = document.querySelector('[data-slot="context-menu-content"]');
    expect(content?.textContent).toContain("Actions");
    expect(content?.textContent).toContain("Open");
    expect(content?.textContent).toContain("↵");
    expect(content?.textContent).toContain("raft.build");
    wrapper.unmount();
  });

  it("records the pointer that opened the menu and preserves caller listeners", async () => {
    const caller = vi.fn();
    const observed = ref<{ x: number; y: number } | null>(null);
    const PointProbe = defineComponent({
      setup() {
        const point = useContextMenuPoint();
        return () => {
          observed.value = point?.value ?? null;
          return h("span", { "data-testid": "point" });
        };
      },
    });
    const wrapper = mount(
      defineComponent({
        render() {
          return h(ContextMenu, () => [
            h(
              ContextMenuTrigger,
              { onContextmenu: caller, "data-testid": "area" },
              { default: () => "Right-click me" },
            ),
            h(ContextMenuContent, { forceMount: true }, () => h(PointProbe)),
          ]);
        },
      }),
      { attachTo: document.body },
    );
    wrapper.get('[data-testid="area"]').element.dispatchEvent(
      new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: 37,
        clientY: 52,
      }),
    );
    await nextTick();
    expect(caller).toHaveBeenCalledOnce();
    expect(observed.value).toEqual({ x: 37, y: 52 });
    wrapper.unmount();
  });
});
