import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Spinner from "./Spinner.vue";

describe("Spinner", () => {
  it("renders four pixels with status semantics", () => {
    const wrapper = mount(Spinner);
    expect(wrapper.attributes("role")).toBe("status");
    expect(wrapper.attributes("aria-label")).toBe("Loading");
    expect(wrapper.findAll("[data-spinner-pixel]")).toHaveLength(4);
  });

  it("accepts a custom label and size", () => {
    const wrapper = mount(Spinner, { props: { label: "Connecting", size: "lg" } });
    expect(wrapper.attributes("aria-label")).toBe("Connecting");
    expect(wrapper.attributes("data-size")).toBe("lg");
  });

  it("keeps caller role and data-slot overrides", () => {
    const wrapper = mount(Spinner, {
      props: { as: "div" },
      attrs: {
        role: "img",
        "data-slot": "progress-spinner",
        "data-size": "caller-size",
        "aria-label": "Connecting",
      },
    });
    expect(wrapper.element.tagName).toBe("DIV");
    expect(wrapper.attributes("role")).toBe("img");
    expect(wrapper.attributes("data-slot")).toBe("progress-spinner");
    expect(wrapper.attributes("data-size")).toBe("caller-size");
    expect(wrapper.attributes("aria-label")).toBe("Connecting");
  });
});
