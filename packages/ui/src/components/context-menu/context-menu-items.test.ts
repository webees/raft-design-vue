import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuCheckboxItemIndicator,
  ContextMenuContent,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuRadioItemIndicator,
  ContextMenuTrigger,
} from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("ContextMenu selection items", () => {
  it("exposes checkbox and radio semantics and forwards value changes", async () => {
    const onChecked = vi.fn();
    const onRadio = vi.fn();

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
                  default: () => [
                    h(
                      ContextMenuCheckboxItem,
                      {
                        modelValue: true,
                        class: "caller-checkbox",
                        "data-testid": "checkbox",
                        "onUpdate:modelValue": onChecked,
                      },
                      {
                        default: () => [
                          h("span", null, "Pin"),
                          h(ContextMenuCheckboxItemIndicator, null, { default: () => "✓" }),
                        ],
                      },
                    ),
                    h(
                      ContextMenuRadioGroup,
                      {
                        modelValue: "alpha",
                        "onUpdate:modelValue": onRadio,
                      },
                      {
                        default: () =>
                          h(
                            ContextMenuRadioItem,
                            {
                              value: "alpha",
                              class: "caller-radio",
                              "data-testid": "radio",
                            },
                            {
                              default: () => [
                                h("span", null, "Alpha"),
                                h(ContextMenuRadioItemIndicator, null, {
                                  default: () => "selected",
                                }),
                              ],
                            },
                          ),
                      },
                    ),
                  ],
                },
              ),
            ],
          },
        ),
    });

    const wrapper = mount(Host, { attachTo: document.body });
    const checkbox = document.body.querySelector<HTMLElement>('[data-testid="checkbox"]');
    const radio = document.body.querySelector<HTMLElement>('[data-testid="radio"]');

    expect(checkbox?.getAttribute("role")).toBe("menuitemcheckbox");
    expect(checkbox?.getAttribute("aria-checked")).toBe("true");
    expect(checkbox?.classList.contains("caller-checkbox")).toBe(true);
    expect(checkbox?.textContent).toContain("✓");

    expect(radio?.getAttribute("role")).toBe("menuitemradio");
    expect(radio?.getAttribute("aria-checked")).toBe("true");
    expect(radio?.classList.contains("caller-radio")).toBe(true);
    expect(radio?.textContent).toContain("selected");

    checkbox?.click();
    radio?.click();
    await nextTick();

    expect(onChecked).toHaveBeenCalledWith(false);
    expect(onRadio).toHaveBeenCalledWith("alpha");

    wrapper.unmount();
    expect(document.body.querySelector('[data-testid="checkbox"]')).toBeNull();
  });
});
