import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import ScrollAreaContent from "./ScrollAreaContent.vue";

describe("ScrollAreaContent", () => {
  it("merges its layout class with caller class and attributes", () => {
    const wrapper = mount(ScrollAreaContent, {
      props: { class: "caller-content" },
      attrs: { "aria-label": "Results", "data-testid": "content" },
      slots: { default: "Rows" },
    });

    expect(wrapper.attributes("data-slot")).toBe("scroll-area-content");
    expect(wrapper.attributes("aria-label")).toBe("Results");
    expect(wrapper.attributes("data-testid")).toBe("content");
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["r-scroll-area__content", "caller-content"]),
    );
    expect(wrapper.text()).toBe("Rows");
  });

  it("allows the slot name to be supplied by the caller", () => {
    const wrapper = mount(ScrollAreaContent, {
      attrs: { "data-slot": "custom-scroll-content" },
      slots: { default: "Rows" },
    });

    expect(wrapper.attributes("data-slot")).toBe("custom-scroll-content");
  });
});
