import { mount } from "@vue/test-utils";
import { expect, it, vi } from "vitest";
import { h } from "vue";

import MobileNavItem from "./MobileNavItem.vue";
import MobileNavRoot from "./MobileNavRoot.vue";

it("keeps caller data-slot and ARIA overrides on mobile nav parts", () => {
  const onClick = vi.fn();
  const wrapper = mount(MobileNavRoot, {
    attrs: { "data-slot": "custom-root" },
    slots: {
      default: () =>
        h(
          MobileNavItem,
          {
            selected: true,
            nativeButton: false,
            "aria-disabled": "true",
            "aria-pressed": "false",
            "data-description": "kept",
            "data-selected": "false",
            "data-slot": "custom-item",
            onClick,
            role: "menuitem",
            tabindex: "-1",
            type: "submit",
          },
          { default: () => "Home" },
        ),
    },
  });

  expect(wrapper.attributes("data-slot")).toBe("custom-root");
  const item = wrapper.get("span");
  expect(item.attributes()).toMatchObject({
    "aria-disabled": "true",
    "aria-pressed": "false",
    "data-description": "kept",
    "data-selected": "false",
    "data-slot": "custom-item",
    role: "menuitem",
    tabindex: "-1",
    type: "submit",
  });
});
