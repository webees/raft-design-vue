import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { Quote } from "./parts";

describe("Quote", () => {
  it("renders a blockquote behind the quote bar and forwards attrs", () => {
    const wrapper = mount(Quote, {
      attrs: {
        cite: "https://example.com/quote",
        class: ["custom", "pl-6"],
        "data-slot": "caller-quote",
      },
      slots: { default: "Stay hungry, stay foolish." },
    });
    expect(wrapper.element.tagName).toBe("BLOCKQUOTE");
    expect(wrapper.attributes("data-slot")).toBe("caller-quote");
    expect(wrapper.attributes("cite")).toBe("https://example.com/quote");
    expect(wrapper.text()).toBe("Stay hungry, stay foolish.");
    expect(wrapper.classes()).toContain("border-l-2");
    expect(wrapper.classes()).toContain("custom");
    expect(wrapper.classes()).toContain("pl-6");
    expect(wrapper.classes()).not.toContain("pl-2.5");
  });
});
