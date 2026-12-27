import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPinnedFooter,
  DropdownMenuPopup,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("DropdownMenu composition", () => {
  it("renders nested submenu triggers, indicators and content", async () => {
    const Host = defineComponent({
      render: () =>
        h(
          DropdownMenu,
          { open: true },
          {
            default: () => [
              h(DropdownMenuTrigger, null, { default: () => "Open" }),
              h(
                DropdownMenuContent,
                { forceMount: true },
                {
                  default: () =>
                    h(
                      DropdownMenuSub,
                      { open: true },
                      {
                        default: () => [
                          h(
                            DropdownMenuSubTrigger,
                            {
                              class: "caller-subtrigger",
                              "data-testid": "subtrigger",
                            },
                            { default: () => "More" },
                          ),
                          h(
                            DropdownMenuSubContent,
                            {
                              forceMount: true,
                              "data-testid": "subcontent",
                            },
                            {
                              default: () =>
                                h(
                                  DropdownMenuItem,
                                  { "data-testid": "nested-item" },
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
    const content = document.body.querySelector<HTMLElement>('[data-testid="subcontent"]');
    const nested = document.body.querySelector<HTMLElement>('[data-testid="nested-item"]');

    expect(trigger?.getAttribute("role")).toBe("menuitem");
    expect(trigger?.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger?.classList.contains("caller-subtrigger")).toBe(true);
    expect(
      trigger?.querySelector("[data-slot=dropdown-menu-submenu-trigger-indicator]"),
    ).not.toBeNull();
    expect(content?.querySelector("[data-slot=dropdown-menu-content]")).not.toBeNull();
    expect(nested?.getAttribute("role")).toBe("menuitem");
    expect(nested?.textContent).toContain("Nested action");

    wrapper.unmount();
  });

  it("merges static popup classes while retaining caller attributes", () => {
    const wrapper = mount(DropdownMenuPopup, {
      attrs: {
        class: "caller-popup",
        "data-testid": "popup",
        "aria-label": "Actions",
      },
      slots: { default: "Content" },
    });

    expect(wrapper.attributes("data-slot")).toBe("dropdown-menu-popup");
    expect(wrapper.attributes("aria-label")).toBe("Actions");
    expect(wrapper.classes()).toContain("caller-popup");
    expect(wrapper.classes()).toContain("min-w-60");
    expect(wrapper.text()).toBe("Content");
  });

  it("renders a static pinned footer with its separator and caller classes", () => {
    const wrapper = mount(DropdownMenuPinnedFooter, {
      attrs: {
        class: "caller-footer",
        "data-testid": "footer",
        "aria-label": "Pinned actions",
      },
      slots: { default: "Pin action" },
    });

    const footer = wrapper.get('[data-slot="dropdown-menu-pinned-footer"]');
    expect(footer.attributes("aria-label")).toBe("Pinned actions");
    expect(footer.classes()).toContain("caller-footer");
    expect(footer.find("[data-slot=dropdown-menu-separator]").exists()).toBe(true);
    expect(footer.text()).toContain("Pin action");
  });
});
