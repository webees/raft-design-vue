import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Switch from "./Switch.vue";

describe("Switch", () => {
  it("renders a thumb and the track recipe", () => {
    const wrapper = mount(Switch);
    expect(wrapper.find("[data-slot=switch]").exists()).toBe(true);
    expect(wrapper.find("[data-slot=switch-thumb]").exists()).toBe(true);
    expect(wrapper.find("[data-slot=switch]").classes()).toContain("rounded-full");
  });

  it("reflects the model state", () => {
    const checked = mount(Switch, { props: { modelValue: true } });
    expect(checked.find("[data-slot=switch]").attributes("data-state")).toBe("checked");
    expect(checked.find("[data-slot=switch]").attributes("data-checked")).toBe("");
    expect(checked.find("[data-slot=switch]").attributes("data-unchecked")).toBeUndefined();

    const unchecked = mount(Switch, { props: { modelValue: false } });
    expect(unchecked.find("[data-slot=switch]").attributes("data-state")).toBe("unchecked");
    expect(unchecked.find("[data-slot=switch]").attributes("data-checked")).toBeUndefined();
    expect(unchecked.find("[data-slot=switch]").attributes("data-unchecked")).toBe("");
  });
});
