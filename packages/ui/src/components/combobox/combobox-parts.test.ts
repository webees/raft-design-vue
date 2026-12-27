import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import { Combobox, ComboboxChips, ComboboxPopup, ComboboxTrigger, ComboboxValue } from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("Combobox composition parts", () => {
  it("derives trigger, value and chip contents from the selected values", async () => {
    const value = ref<readonly string[]>(["alpha", "beta"]);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            Combobox,
            {
              multiple: true,
              modelValue: value.value,
              "onUpdate:modelValue": (next: string | string[] | null) => {
                value.value = next == null ? [] : Array.isArray(next) ? next : [next];
              },
            },
            {
              default: () => [
                h(
                  ComboboxTrigger,
                  {
                    class: "caller-trigger",
                    "aria-label": "Frameworks",
                  },
                  { default: () => h(ComboboxValue, { class: "caller-value" }) },
                ),
                h(
                  ComboboxChips,
                  {
                    className: "from-prop",
                    class: "caller-chips",
                    "data-testid": "chips",
                  },
                  {
                    default: ({ values }: { values: readonly string[] }) =>
                      h("span", { "data-testid": "chip-values" }, values.join("|")),
                  },
                ),
              ],
            },
          );
      },
    });

    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();

    const trigger = document.body.querySelector<HTMLElement>('[data-slot="combobox-trigger"]');
    const valueNode = document.body.querySelector<HTMLElement>('[data-slot="combobox-value"]');
    const chips = document.body.querySelector<HTMLElement>('[data-testid="chips"]');

    expect(trigger?.getAttribute("aria-label")).toBe("Frameworks");
    expect(trigger?.hasAttribute("data-has-value")).toBe(true);
    expect(trigger?.classList.contains("caller-trigger")).toBe(true);
    expect(trigger?.querySelector('[data-slot="combobox-trigger-content"]')).not.toBeNull();
    expect(valueNode?.textContent).toBe("alpha, beta");
    expect(valueNode?.classList.contains("caller-value")).toBe(true);
    expect(chips?.getAttribute("data-slot")).toBe("combobox-chips");
    expect(chips?.classList.contains("from-prop")).toBe(true);
    expect(chips?.classList.contains("caller-chips")).toBe(true);
    expect(document.body.querySelector('[data-testid="chip-values"]')?.textContent).toBe(
      "alpha|beta",
    );

    value.value = [];
    await nextTick();

    expect(trigger?.hasAttribute("data-has-value")).toBe(false);
    expect(document.body.querySelector('[data-testid="chip-values"]')?.textContent).toBe("");

    wrapper.unmount();
  });

  it("renders the static popup with available-size variables", () => {
    const wrapper = mount(ComboboxPopup, {
      attrs: {
        class: "caller-popup",
        "data-testid": "popup",
        "aria-label": "Choices",
      },
      slots: { default: "Content" },
    });

    expect(wrapper.attributes("data-slot")).toBe("combobox-content");
    expect(wrapper.attributes("aria-label")).toBe("Choices");
    expect(wrapper.classes()).toContain("caller-popup");
    expect(wrapper.attributes("style")).toContain("--available-width");
    expect(wrapper.attributes("style")).toContain("--available-height");
    expect(wrapper.text()).toBe("Content");
  });
});
