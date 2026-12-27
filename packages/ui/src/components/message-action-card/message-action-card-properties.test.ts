import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";

import MessageActionCardProperties from "./MessageActionCardProperties.vue";

describe("MessageActionCardProperties", () => {
  it("renders a description list with the configured slot and class", () => {
    const wrapper = mount(MessageActionCardProperties, {
      attrs: {
        class: "caller-properties",
        "data-slot": "custom-properties",
        "aria-label": "Action details",
      },
      slots: {
        default: () => h("div", { "data-slot": "message-action-card-property" }, "Model: Raft"),
      },
    });

    expect(wrapper.element.tagName).toBe("DL");
    expect(wrapper.attributes("data-slot")).toBe("custom-properties");
    expect(wrapper.attributes("aria-label")).toBe("Action details");
    expect(wrapper.classes()).toContain("caller-properties");
    expect(wrapper.find('[data-slot="message-action-card-property"]').text()).toBe("Model: Raft");
  });
});
