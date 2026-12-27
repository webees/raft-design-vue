import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick } from "vue";
import { describe, expect, it } from "vitest";

import { Combobox, ComboboxInput, ComboboxInputGroup } from ".";

function mountInput(host: (inputProps: Record<string, unknown>) => ReturnType<typeof h>) {
  const Host = defineComponent({
    setup() {
      return () => h(Combobox, {}, { default: () => host({}) });
    },
  });
  return mount(Host, { attachTo: document.body });
}

describe("ComboboxInput", () => {
  it("applies password-manager suppression attributes and classes", async () => {
    const wrapper = mountInput(() =>
      h(ComboboxInput, {
        "aria-label": "Search",
        suppressPasswordManager: true,
        class: "caller-input",
        "data-testid": "input",
      }),
    );
    await nextTick();
    const input = wrapper.get('[data-slot="combobox-input"]');
    expect(input.attributes("data-1p-ignore")).toBe("true");
    expect(input.attributes("data-bwignore")).toBe("true");
    expect(input.attributes("data-form-type")).toBe("other");
    expect(input.attributes("data-lpignore")).toBe("true");
    expect(input.classes()).toContain("keeper-ignore");
    expect(input.classes()).toContain("caller-input");
    expect(input.classes()).toContain("text-callout");
  });

  it("uses the group owner context and respects an explicit control owner", async () => {
    const grouped = mountInput(() =>
      h(ComboboxInputGroup, {}, { default: () => h(ComboboxInput, { "aria-label": "Grouped" }) }),
    );
    await nextTick();
    expect(grouped.get('[data-slot="combobox-input"]').classes()).toContain("text-callout");

    const controlled = mountInput(() =>
      h(ComboboxInput, { "aria-label": "Controlled", owner: "control" }),
    );
    await nextTick();
    expect(controlled.get('[data-slot="combobox-input"]').classes()).toContain("text-body");
  });
});
