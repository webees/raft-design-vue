import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import * as CornerTagParts from "./parts";

describe("CornerTag", () => {
  it("forwards class and slot data while letting callers override the slot", () => {
    const wrapper = mount(CornerTagParts.CornerTag, {
      attrs: { class: "custom-tag", "data-slot": "custom-corner" },
    });
    expect(wrapper.attributes("data-slot")).toBe("custom-corner");
    expect(wrapper.classes()).toContain("custom-tag");
    expect(wrapper.classes()).toContain("rounded-es-container");
  });

  it("hides the spacer by default and preserves an explicit override", () => {
    expect(mount(CornerTagParts.CornerTagSpacer).attributes("aria-hidden")).toBe("true");
    const visible = mount(CornerTagParts.CornerTagSpacer, {
      attrs: { "aria-hidden": "false" },
    });
    expect(visible.attributes("aria-hidden")).toBe("false");
  });
});
