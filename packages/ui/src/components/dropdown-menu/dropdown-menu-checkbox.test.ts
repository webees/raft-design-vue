import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("DropdownMenuCheckboxItem", () => {
  it("renders checked state, default indicator and value updates", async () => {
    const onUpdate = vi.fn();
    const Host = defineComponent({
      render: () =>
        h(
          DropdownMenu,
          { open: true },
          {
            default: () => [
              h(DropdownMenuTrigger, null, { default: () => "View" }),
              h(
                DropdownMenuContent,
                { forceMount: true },
                {
                  default: () =>
                    h(
                      DropdownMenuCheckboxItem,
                      {
                        modelValue: true,
                        class: "caller-checkbox",
                        "data-testid": "checkbox",
                        "onUpdate:modelValue": onUpdate,
                      },
                      { default: () => "Show hidden" },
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

    const checkbox = document.body.querySelector<HTMLElement>('[data-testid="checkbox"]');
    expect(checkbox?.getAttribute("role")).toBe("menuitemcheckbox");
    expect(checkbox?.getAttribute("aria-checked")).toBe("true");
    expect(checkbox?.classList.contains("caller-checkbox")).toBe(true);
    expect(checkbox?.textContent).toContain("Show hidden");
    expect(checkbox?.querySelector('[data-slot="dropdown-menu-item-indicator"]')).not.toBeNull();

    checkbox?.click();
    await nextTick();
    expect(onUpdate).toHaveBeenCalledWith(false);

    wrapper.unmount();
  });
});
