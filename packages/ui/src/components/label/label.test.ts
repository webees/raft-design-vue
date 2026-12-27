import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import { Label, LabelAsterisk, LabelOptional, LabelSub } from "./parts";

describe("Label", () => {
  it("defaults to the md label recipe", () => {
    const wrapper = mount(Label, { slots: { default: "Name" } });
    expect(wrapper.element.tagName).toBe("LABEL");
    expect(wrapper.attributes("data-slot")).toBe("label");
    expect(wrapper.classes()).toContain("text-footnote");
  });

  it("marks disabled labels", () => {
    const wrapper = mount(Label, { props: { disabled: true }, slots: { default: "Name" } });
    expect(wrapper.attributes("data-disabled")).toBe("");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
  });

  it("renders the optional marker", () => {
    const wrapper = mount(LabelOptional);
    expect(wrapper.text()).toBe("(optional)");
    expect(wrapper.attributes("data-slot")).toBe("label-optional");

    const custom = mount(LabelOptional, { slots: { default: () => "(custom)" } });
    expect(custom.text()).toBe("(custom)");
  });

  it("supports polymorphic roots and caller attribute overrides", () => {
    const wrapper = mount(Label, {
      props: { as: "span", disabled: true },
      attrs: {
        "data-slot": "caller-label",
        "aria-disabled": "false",
        class: "caller-class",
      },
      slots: { default: () => "Name" },
    });

    expect(wrapper.element.tagName).toBe("SPAN");
    expect(wrapper.attributes("data-slot")).toBe("caller-label");
    expect(wrapper.attributes("aria-disabled")).toBe("false");
    expect(wrapper.attributes("data-disabled")).toBe("");
    expect(wrapper.classes()).toContain("caller-class");
  });

  it("merges marker attributes and keeps fixed spans", () => {
    const wrapper = mount(LabelSub, {
      attrs: { "data-slot": "caller-sub", class: "ml-1" },
      slots: { default: () => "details" },
    });
    expect(wrapper.element.tagName).toBe("SPAN");
    expect(wrapper.attributes("data-slot")).toBe("caller-sub");
    expect(wrapper.classes()).toContain("ml-1");
    expect(wrapper.classes()).toContain("normal-case");

    const asterisk = mount(LabelAsterisk, { slots: { default: () => "!" } });
    expect(asterisk.text()).toBe("!");
  });

  it("merges props onto an asChild element", () => {
    const wrapper = mount(Label, {
      props: { asChild: true, size: "sm" },
      slots: { default: () => h("span", { id: "caller-label" }, "Name") },
    });
    expect(wrapper.element.tagName).toBe("SPAN");
    expect(wrapper.attributes("id")).toBe("caller-label");
    expect(wrapper.attributes("data-slot")).toBe("label");
    expect(wrapper.classes()).toContain("text-caption");
  });
});
