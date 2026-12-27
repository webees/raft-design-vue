import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import { Combobox, ComboboxContent, ComboboxEmpty } from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("ComboboxEmpty", () => {
  it("renders slotted empty content with merged classes and caller attributes", async () => {
    const Host = defineComponent({
      render: () =>
        h(
          Combobox,
          { defaultOpen: true },
          {
            default: () =>
              h(
                ComboboxContent,
                { forceMount: true },
                {
                  default: () =>
                    h(
                      ComboboxEmpty,
                      {
                        className: "caller-empty",
                        class: "caller-class",
                        "data-testid": "empty",
                      },
                      { default: () => "No matching results" },
                    ),
                },
              ),
          },
        ),
    });

    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    await nextTick();
    const empty = document.body.querySelector('[data-slot="combobox-empty"]');
    const content = empty?.querySelector('[data-slot="combobox-empty-content"]');

    expect(empty).not.toBeNull();
    expect(empty?.getAttribute("data-testid")).toBe("empty");
    expect(content?.textContent).toBe("No matching results");
    expect(content?.classList.contains("caller-empty")).toBe(true);
    expect(content?.classList.contains("caller-class")).toBe(true);

    wrapper.unmount();
    expect(document.body.querySelector('[data-slot="combobox-empty"]')).toBeNull();
  });
});
