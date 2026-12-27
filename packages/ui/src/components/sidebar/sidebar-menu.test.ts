import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import { SidebarMenu } from ".";

describe("SidebarMenu", () => {
  it("renders a caller-overridable button with merged classes", () => {
    const wrapper = mount(SidebarMenu, {
      props: { class: "caller-menu" },
      attrs: {
        type: "submit",
        "data-slot": "custom-sidebar-menu",
        "aria-label": "Open menu",
      },
      slots: { default: "Menu" },
    });

    expect(wrapper.element.tagName).toBe("BUTTON");
    expect(wrapper.attributes("type")).toBe("submit");
    expect(wrapper.attributes("data-slot")).toBe("custom-sidebar-menu");
    expect(wrapper.attributes("aria-label")).toBe("Open menu");
    expect(wrapper.classes()).toContain("caller-menu");
    expect(wrapper.text()).toBe("Menu");
  });
});
