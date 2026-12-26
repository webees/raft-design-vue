import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import Skeleton from "./Skeleton.vue";

describe("Skeleton", () => {
  it("renders the default block placeholder as decorative", () => {
    const wrapper = mount(Skeleton);
    expect(wrapper.attributes("data-slot")).toBe("skeleton");
    expect(wrapper.attributes("data-variant")).toBe("block");
    expect(wrapper.attributes("aria-hidden")).toBe("true");
  });

  it("keeps caller overrides for accessibility, data and classes", () => {
    const wrapper = mount(Skeleton, {
      props: { variant: "circle" },
      attrs: {
        "aria-hidden": "false",
        "data-slot": "avatar-placeholder",
        "data-variant": "caller-variant",
        class: ["caller-class", { "rounded-full": true }],
      },
    });
    expect(wrapper.attributes("aria-hidden")).toBe("false");
    expect(wrapper.attributes("data-slot")).toBe("avatar-placeholder");
    expect(wrapper.attributes("data-variant")).toBe("caller-variant");
    expect(wrapper.classes()).toEqual(expect.arrayContaining(["caller-class", "rounded-full"]));
    expect(wrapper.classes()).not.toContain("rounded-sticker");
  });
});
