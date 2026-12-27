import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import { helperText } from "../../lib/helper-text";
import { TextHeading, TextMono, TextSans } from "./parts";

describe("Text", () => {
  it("renders headings at the matching level", () => {
    const wrapper = mount(TextHeading, { props: { level: 2 }, slots: { default: "Title" } });
    expect(wrapper.element.tagName).toBe("H2");
    expect(wrapper.attributes("data-slot")).toBe("text-heading");
    expect(wrapper.classes()).toContain("text-5xl/14");
  });

  it("renders sans text with color variants", () => {
    const wrapper = mount(TextSans, {
      props: { size: "small", variant: "danger" },
      slots: { default: "Careful" },
    });
    expect(wrapper.element.tagName).toBe("P");
    expect(wrapper.attributes("data-variant")).toBe("danger");
  });

  it("renders mono text", () => {
    const wrapper = mount(TextMono, { props: { size: "meta" }, slots: { default: "v0.1" } });
    expect(wrapper.classes()).toContain("font-mono");
  });

  it("supports caller attributes and polymorphic rendering", () => {
    const wrapper = mount(TextSans, {
      props: { as: "span", size: "small", variant: "danger" },
      attrs: {
        "data-slot": "caller-text",
        "data-size": "caller-size",
        "data-variant": "caller-variant",
        class: "caller-class",
      },
      slots: { default: () => "Careful" },
    });

    expect(wrapper.element.tagName).toBe("SPAN");
    expect(wrapper.attributes("data-slot")).toBe("caller-text");
    expect(wrapper.attributes("data-size")).toBe("caller-size");
    expect(wrapper.attributes("data-variant")).toBe("caller-variant");
    expect(wrapper.classes()).toContain("caller-class");
    expect(wrapper.classes()).toContain("text-danger-strong");
  });

  it("applies helper-text metadata for muted copy", () => {
    const description = helperText("Only visible to members.", {
      why: "audience",
      about: "visibility",
    });
    const wrapper = mount(TextMono, {
      props: { variant: "muted" },
      slots: { default: () => h(description) },
    });

    expect(wrapper.text()).toBe("Only visible to members.");
    expect(wrapper.attributes("data-why")).toBe("audience");
    expect(wrapper.attributes("data-about")).toBe("visibility");
    expect(wrapper.classes()).toContain("text-foreground-muted");
    expect(wrapper.findComponent(description).exists()).toBe(false);
  });
});
