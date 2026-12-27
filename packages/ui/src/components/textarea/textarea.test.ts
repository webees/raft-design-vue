import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Textarea from "./Textarea.vue";

describe("Textarea", () => {
  it("maps both invalid prop and upstream data-invalid attributes", () => {
    const prop = mount(Textarea, { props: { invalid: true } });
    expect(prop.attributes("data-invalid")).toBe("true");
    expect(prop.attributes("aria-invalid")).toBe("true");

    const attr = mount(Textarea, { attrs: { "data-invalid": "required" } });
    expect(attr.attributes("data-invalid")).toBe("required");
    expect(attr.attributes("aria-invalid")).toBe("true");
  });

  it("leaves a valid field unmarked", () => {
    const wrapper = mount(Textarea);
    expect(wrapper.attributes("data-invalid")).toBeUndefined();
    expect(wrapper.attributes("aria-invalid")).toBeUndefined();
  });
});
