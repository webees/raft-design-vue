import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemDescription,
  SelectItemText,
  SelectList,
  SelectScrollDownArrow,
  SelectScrollUpArrow,
  SelectTrigger,
  SelectValue,
} from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("Select content parts", () => {
  it("connects item labels and descriptions to the option", async () => {
    const Host = defineComponent({
      render: () =>
        h(
          Select,
          { defaultOpen: true, defaultValue: "a" },
          {
            default: () => [
              h(SelectTrigger, { "aria-label": "Choice", "data-slot": "caller-trigger" }, () =>
                h(SelectValue, {}, { default: () => "Alpha" }),
              ),
              h(
                SelectContent,
                {
                  forceMount: true,
                  "data-slot": "caller-content",
                  style: { "--caller-content": "1" },
                },
                {
                  default: () =>
                    h(SelectList, null, {
                      default: () =>
                        h(
                          SelectItem,
                          { value: "a", "data-testid": "item" },
                          {
                            default: () => [
                              h(
                                SelectItemText,
                                { "data-slot": "caller-option-label" },
                                { default: () => "Alpha" },
                              ),
                              h(
                                SelectItemDescription,
                                {
                                  id: "alpha-description",
                                  class: "caller-description",
                                  "data-slot": "caller-option-description",
                                },
                                { default: () => "First option" },
                              ),
                            ],
                          },
                        ),
                    }),
                },
              ),
            ],
          },
        ),
    });

    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    await nextTick();

    const item = document.body.querySelector<HTMLElement>('[data-testid="item"]');
    const text = document.body.querySelector<HTMLElement>('[data-slot="caller-option-label"]');
    const description = document.body.querySelector<HTMLElement>(
      '[data-slot="caller-option-description"]',
    );
    const trigger = document.body.querySelector<HTMLElement>('[data-slot="caller-trigger"]');
    const content = document.body.querySelector<HTMLElement>('[data-slot="caller-content"]');

    expect(trigger).not.toBeNull();
    expect(content).not.toBeNull();
    expect(content?.style.getPropertyValue("--caller-content")).toBe("1");
    expect(item?.getAttribute("aria-labelledby")).toBe(text?.id);
    expect(item?.getAttribute("aria-describedby")).toBe("alpha-description");
    expect(description?.id).toBe("alpha-description");
    expect(description?.classList.contains("caller-description")).toBe(true);
    expect(description?.textContent).toBe("First option");

    wrapper.unmount();
  });

  it("mounts down and up scroll arrows inside select content", async () => {
    const Host = defineComponent({
      render: () =>
        h(
          Select,
          { defaultOpen: true, defaultValue: "a" },
          {
            default: () => [
              h(SelectTrigger, { "aria-label": "Choice" }),
              h(
                SelectContent,
                { forceMount: true },
                {
                  default: () => [
                    h(SelectScrollUpArrow, {
                      class: "caller-up",
                      "data-slot": "caller-up-arrow",
                      "data-testid": "up-arrow",
                    }),
                    h(SelectList, null, {
                      default: () =>
                        h(SelectItem, { value: "a" }, () =>
                          h(SelectItemText, null, {
                            default: () => "Alpha",
                          }),
                        ),
                    }),
                    h(
                      SelectScrollDownArrow,
                      {
                        class: "caller-down",
                        "data-slot": "caller-down-arrow",
                        "data-testid": "down-arrow",
                      },
                      { default: () => h("span", { "data-testid": "down-icon" }, "↓") },
                    ),
                  ],
                },
              ),
            ],
          },
        ),
    });

    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    await nextTick();

    const viewport = document.body.querySelector<HTMLElement>('[data-slot="select-list"]');
    expect(viewport).not.toBeNull();
    Object.defineProperties(viewport as HTMLElement, {
      clientHeight: { configurable: true, value: 40 },
      scrollHeight: { configurable: true, value: 120 },
    });
    (viewport as HTMLElement).scrollTop = 20;
    await vi.waitFor(() => {
      viewport?.dispatchEvent(new Event("scroll"));
      expect(document.body.querySelector('[data-testid="down-icon"]')).not.toBeNull();
      expect(document.body.querySelector('[data-testid="up-arrow"]')).not.toBeNull();
    });
    expect(
      document.body.querySelector('[data-testid="down-arrow"]')?.getAttribute("data-slot"),
    ).toBe("caller-down-arrow");
    expect(document.body.querySelector('[data-testid="up-arrow"]')?.getAttribute("data-slot")).toBe(
      "caller-up-arrow",
    );

    wrapper.unmount();
  });
});
