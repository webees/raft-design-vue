import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Avatar from "./Avatar.vue";
import AvatarBadge from "./AvatarBadge.vue";
import { AvatarOrigin } from "./AvatarOrigin";

describe("Avatar", () => {
  it("renders the sticker frame with size and type data", () => {
    const wrapper = mount(Avatar, { props: { size: "lg", type: "human" } });
    expect(wrapper.attributes("data-slot")).toBe("avatar");
    expect(wrapper.attributes("data-size")).toBe("lg");
    expect(wrapper.classes()).toContain("size-[51px]");
    expect(wrapper.classes()).toContain("bg-palette-lavender");
  });

  it("renders a fallback icon by default", () => {
    const wrapper = mount(Avatar);
    expect(wrapper.find("[data-slot=avatar-fallback]").exists()).toBe(true);
  });
});

describe("AvatarBadge", () => {
  it("supports the top-right badge position", () => {
    const wrapper = mount(AvatarBadge, { props: { position: "top-right" } });
    expect(wrapper.classes()).toContain("-top-1");
    expect(wrapper.classes()).toContain("bottom-auto");
  });

  it("maps presence onto the status color variable", () => {
    const wrapper = mount(AvatarBadge, { props: { presence: "busy" } });
    expect(wrapper.classes()).toContain("[--status-color:var(--presence-busy)]");
    expect(wrapper.classes()).toContain("size-[11px]");
    expect(wrapper.classes()).toContain("bg-(--status-color)");
    expect(wrapper.find("[data-slot=avatar-badge-dot]").exists()).toBe(false);
  });

  it("keeps caller styles alongside an offset and lets custom content omit dot styles", () => {
    const positioned = mount(AvatarBadge, {
      props: { offset: ["20%", 4] },
      attrs: { style: "color: red" },
    });
    expect(positioned.attributes("style")).toContain("top: 4px");
    expect(positioned.attributes("style")).toContain("left: 20%");
    expect(positioned.attributes("style")).toContain("color: red");

    const custom = mount(AvatarBadge, {
      attrs: { class: "my-badge" },
      slots: { default: () => "!" },
    });
    expect(custom.classes()).toContain("my-badge");
    expect(custom.classes()).not.toContain("bg-(--status-color)");
    expect(custom.text()).toBe("!");
  });

  it("omits presence-dot styles when rendered as another element", () => {
    const wrapper = mount(AvatarBadge, { props: { as: "svg", presence: "online" } });

    expect(wrapper.element.tagName.toLowerCase()).toBe("svg");
    expect(wrapper.classes()).not.toContain("bg-(--status-color)");
  });

  it("allows callers to override data-slot", () => {
    const wrapper = mount(AvatarBadge, { attrs: { "data-slot": "presence-dot" } });
    expect(wrapper.attributes("data-slot")).toBe("presence-dot");
  });
});

describe("AvatarOrigin", () => {
  it("renders a server origin tile with forwarded attributes", () => {
    const wrapper = mount(AvatarOrigin, {
      attrs: { class: "custom-origin", "data-slot": "custom-origin" },
    });
    expect(wrapper.attributes("data-slot")).toBe("custom-origin");
    expect(wrapper.attributes("data-type")).toBe("server");
    expect(wrapper.classes()).toContain("custom-origin");
    expect(wrapper.classes()).toContain("border-sticker-ink");
  });

  it("supports an explicit render element", () => {
    const wrapper = mount(AvatarOrigin, { props: { as: "div" } });
    expect(wrapper.element.tagName).toBe("DIV");
  });
});
