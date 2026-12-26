import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { InlineCode } from "./parts";

describe("InlineCode", () => {
  it("renders code with the inline recipe", () => {
    const wrapper = mount(InlineCode, { slots: { default: "bun install" } });
    expect(wrapper.element.tagName).toBe("CODE");
    expect(wrapper.text()).toBe("bun install");
    expect(wrapper.classes()).toContain("font-mono");
    expect(wrapper.attributes("data-slot")).toBe("inline-code");
  });

  it("renders the requested element with asChild", () => {
    const wrapper = mount(InlineCode, {
      props: { asChild: true },
      slots: { default: "<kbd class='custom'>⌘K</kbd>" },
    });
    expect(wrapper.element.tagName).toBe("KBD");
    expect(wrapper.classes()).toContain("custom");
  });

  it("renders the in-message treatment with appearance=message", () => {
    const wrapper = mount(InlineCode, {
      props: { appearance: "message" },
      slots: { default: "bun install" },
    });
    expect(wrapper.classes()).toContain("align-baseline");
    expect(wrapper.classes()).toContain("[font-size:0.875em]");
  });

  it("forwards attributes and merges caller classes", () => {
    const wrapper = mount(InlineCode, {
      attrs: {
        class: "rounded-chip px-2",
        "aria-label": "Install command",
        "data-lang": "sh",
        "data-slot": "caller-code",
      },
      slots: { default: "bun install" },
    });
    expect(wrapper.classes()).toContain("rounded-chip");
    expect(wrapper.classes()).toContain("px-2");
    expect(wrapper.classes()).not.toContain("px-1");
    expect(wrapper.attributes("aria-label")).toBe("Install command");
    expect(wrapper.attributes("data-lang")).toBe("sh");
    expect(wrapper.attributes("data-slot")).toBe("caller-code");
  });

  it("switches appearance reactively", async () => {
    const wrapper = mount(InlineCode, { slots: { default: "bun install" } });
    expect(wrapper.classes()).not.toContain("align-baseline");
    await wrapper.setProps({ appearance: "message" });
    expect(wrapper.classes()).toContain("align-baseline");
    expect(wrapper.classes()).toContain("border-0");
  });
});
