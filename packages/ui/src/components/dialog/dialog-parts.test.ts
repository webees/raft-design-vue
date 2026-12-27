import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";

import { DialogNav, DialogSurface } from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("Dialog layout parts", () => {
  it("renders navigation in a contained scroll area with the configured element", () => {
    const wrapper = mount(DialogNav, {
      props: { as: "aside" },
      attrs: { class: "caller-nav", "aria-label": "Dialog sections" },
      slots: { default: "Overview" },
    });

    const nav = wrapper.get('[data-slot="dialog-nav"]');
    expect(nav.element.tagName).toBe("ASIDE");
    expect(nav.attributes("aria-label")).toBe("Dialog sections");
    expect(nav.attributes("tabindex")).toBe("-1");
    expect(nav.classes()).toContain("caller-nav");
    expect(wrapper.text()).toContain("Overview");
  });

  it("resets sheet context and renders a primitive dialog surface", () => {
    const wrapper = mount(DialogSurface, {
      props: { as: "section" },
      attrs: { class: "caller-surface", "aria-label": "Dialog body" },
      slots: { default: "Content" },
    });

    expect(wrapper.element.tagName).toBe("SECTION");
    expect(wrapper.attributes("data-slot")).toBe("dialog-surface");
    expect(wrapper.attributes("aria-label")).toBe("Dialog body");
    expect(wrapper.classes()).toContain("caller-surface");
    expect(wrapper.text()).toBe("Content");
  });
});
