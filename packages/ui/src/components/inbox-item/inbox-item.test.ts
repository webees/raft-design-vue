import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";

import InboxItem from "./InboxItem.vue";

describe("InboxItem", () => {
  it("mirrors active, disabled and compact density on the root", () => {
    const wrapper = mount(InboxItem, {
      props: { active: true, disabled: true, density: "compact" },
      slots: { default: () => "Row" },
    });
    expect(wrapper.attributes("data-slot")).toBe("inbox-item");
    expect(wrapper.attributes("data-active")).toBe("true");
    expect(wrapper.attributes("data-disabled")).toBe("true");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
    expect(wrapper.attributes("data-density")).toBe("compact");
  });

  it("renders the child element when asChild is enabled", () => {
    const wrapper = mount(InboxItem, {
      props: { asChild: true, disabled: true },
      slots: { default: () => h("button", { type: "button" }, "Row") },
    });
    expect(wrapper.element.tagName).toBe("BUTTON");
    expect(wrapper.attributes("data-slot")).toBe("inbox-item");
    expect(wrapper.attributes("data-disabled")).toBe("true");
  });

  it("lets callers override the slot marker", () => {
    const wrapper = mount(InboxItem, {
      attrs: { "data-slot": "custom-inbox-row" },
      slots: { default: () => "Row" },
    });
    expect(wrapper.attributes("data-slot")).toBe("custom-inbox-row");
  });
});
