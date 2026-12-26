import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { IconTile } from "./parts";

describe("IconTile", () => {
  it("renders a decorative neutral tile by default", () => {
    const wrapper = mount(IconTile, { slots: { default: "<svg />" } });
    expect(wrapper.attributes("data-slot")).toBe("icon-tile");
    expect(wrapper.attributes("data-size")).toBe("md");
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.classes()).toContain("bg-fill-muted");
  });

  it("is announced when given an accessible role", () => {
    const wrapper = mount(IconTile, {
      attrs: { role: "img", "aria-label": "Workspace" },
      slots: { default: "<svg />" },
    });
    expect(wrapper.attributes("aria-hidden")).toBeUndefined();
    expect(wrapper.attributes("aria-label")).toBe("Workspace");
  });

  it("maps warning tone and large size", () => {
    const wrapper = mount(IconTile, {
      props: { variant: "warning", size: "lg" },
      slots: { default: "<svg />" },
    });
    expect(wrapper.classes()).toContain("bg-warning-soft");
    expect(wrapper.classes()).toContain("size-[51px]");
  });

  it("lets caller attributes and classes override defaults", () => {
    const wrapper = mount(IconTile, {
      attrs: {
        class: "size-[99px]",
        "data-size": "caller-size",
        "data-slot": "caller-tile",
        "data-channels": "4",
      },
      slots: { default: "<svg />" },
    });
    expect(wrapper.classes()).toContain("size-[99px]");
    expect(wrapper.classes()).not.toContain("size-[35px]");
    expect(wrapper.attributes("data-size")).toBe("caller-size");
    expect(wrapper.attributes("data-slot")).toBe("caller-tile");
    expect(wrapper.attributes("data-channels")).toBe("4");
  });

  it("updates size and variant without remounting", async () => {
    const wrapper = mount(IconTile, { slots: { default: "<svg />" } });
    await wrapper.setProps({ size: "sm", variant: "information" });
    expect(wrapper.attributes("data-size")).toBe("sm");
    expect(wrapper.classes()).toContain("size-[27px]");
    expect(wrapper.classes()).toContain("bg-info-soft");
    expect(wrapper.classes()).not.toContain("size-[35px]");
    expect(wrapper.classes()).not.toContain("bg-fill-muted");
  });
});
