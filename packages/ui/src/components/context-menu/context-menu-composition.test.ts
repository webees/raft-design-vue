import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuPinnedFooter,
  ContextMenuSubContent,
  ContextMenuSubmenu,
  ContextMenuSubmenuTrigger,
  ContextMenuTrigger,
} from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("ContextMenu composition", () => {
  it("renders nested submenu content and its indicator", async () => {
    const Host = defineComponent({
      render: () =>
        h(
          ContextMenu,
          { open: true, modal: false },
          {
            default: () => [
              h(ContextMenuTrigger, null, { default: () => "Surface" }),
              h(
                ContextMenuContent,
                { forceMount: true },
                {
                  default: () =>
                    h(
                      ContextMenuSubmenu,
                      { open: true },
                      {
                        default: () => [
                          h(
                            ContextMenuSubmenuTrigger,
                            { "data-testid": "subtrigger" },
                            { default: () => "More" },
                          ),
                          h(
                            ContextMenuSubContent,
                            { forceMount: true, "data-testid": "subcontent" },
                            {
                              default: () =>
                                h(
                                  ContextMenuItem,
                                  { "data-testid": "nested" },
                                  { default: () => "Nested action" },
                                ),
                            },
                          ),
                        ],
                      },
                    ),
                },
              ),
            ],
          },
        ),
    });

    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    await nextTick();

    const trigger = document.body.querySelector<HTMLElement>('[data-testid="subtrigger"]');
    const subcontent = document.body.querySelector<HTMLElement>('[data-testid="subcontent"]');

    expect(trigger?.getAttribute("role")).toBe("menuitem");
    expect(trigger?.getAttribute("aria-haspopup")).toBe("menu");
    expect(
      trigger?.querySelector("[data-slot=context-menu-submenu-trigger-indicator]"),
    ).not.toBeNull();
    expect(subcontent?.querySelector("[data-testid=nested]")).not.toBeNull();

    wrapper.unmount();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  it("renders a static pinned footer with a separator", () => {
    const wrapper = mount(ContextMenuPinnedFooter, {
      attrs: {
        class: "caller-footer",
        "data-testid": "footer",
        "aria-label": "Pinned actions",
      },
      slots: { default: "Pin action" },
    });

    const footer = wrapper.get('[data-slot="context-menu-pinned-footer"]');
    expect(footer.attributes("aria-label")).toBe("Pinned actions");
    expect(footer.classes()).toContain("caller-footer");
    expect(footer.find('[data-slot="context-menu-separator"]').exists()).toBe(true);
    expect(footer.text()).toContain("Pin action");
  });
});
