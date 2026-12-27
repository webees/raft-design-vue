import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import { Badge } from ".";

const BadgeExperimental = Badge.Experimental;

describe("BadgeExperimental", () => {
  it("uses the experimental label by default", () => {
    const wrapper = mount(BadgeExperimental);
    expect(wrapper.text()).toBe("Experimental");
    expect(wrapper.classes()).toContain("bg-success");
  });

  it("accepts a custom slot and custom element", () => {
    const wrapper = mount(BadgeExperimental, {
      props: { as: "small" },
      slots: { default: "Beta" },
    });
    expect(wrapper.element.tagName).toBe("SMALL");
    expect(wrapper.text()).toBe("Beta");
  });
});
