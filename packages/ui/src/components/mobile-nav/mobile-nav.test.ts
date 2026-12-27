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

it("uses native button defaults and exposes selected state", () => {
  const wrapper = mount(MobileNavItem, {
    props: { selected: true },
    slots: { default: "Home" },
  });
  const item = wrapper.get("button");
  expect(item.attributes("type")).toBe("button");
  expect(item.attributes("aria-pressed")).toBe("true");
  expect(item.attributes("data-selected")).toBe("true");
  expect(item.attributes("data-slot")).toBe("mobile-nav-item");
  expect(item.attributes("tabindex")).toBeUndefined();
});

it("activates a custom element from Enter and Space but ignores irrelevant key events", async () => {
  const onClick = vi.fn();
  const wrapper = mount(MobileNavItem, {
    props: { nativeButton: false },
    attrs: { onClick },
    slots: { default: "Home" },
  });
  const item = wrapper.get("span");

  expect(item.attributes("role")).toBe("button");
  expect(item.attributes("tabindex")).toBe("0");
  await item.trigger("keydown", { key: "Enter" });
  await item.trigger("keydown", { key: " " });
  expect(onClick).toHaveBeenCalledTimes(2);

  await item.trigger("keydown", { key: "ArrowDown" });
  await item.trigger("keydown", { key: "Enter", repeat: true });
  const prevented = new KeyboardEvent("keydown", {
    key: "Enter",
    cancelable: true,
  });
  prevented.preventDefault();
  item.element.dispatchEvent(prevented);
  expect(onClick).toHaveBeenCalledTimes(2);
});

it("blocks disabled custom-element activation and ignores manual activation on native buttons", async () => {
  const blocked = vi.fn();
  const wrapper = mount(MobileNavItem, {
    props: { nativeButton: false, disabled: true },
    attrs: { onClick: blocked },
    slots: { default: "Home" },
  });
  const item = wrapper.get("span");
  expect(item.attributes("tabindex")).toBe("-1");
  expect(item.attributes("aria-disabled")).toBe("true");
  await item.trigger("click");
  await item.trigger("keydown", { key: "Enter" });
  expect(blocked).not.toHaveBeenCalled();

  const nativeClick = vi.fn();
  const native = mount(MobileNavItem, {
    attrs: { onClick: nativeClick },
    slots: { default: "Home" },
  });
  await native.get("button").trigger("keydown", { key: "Enter" });
  expect(nativeClick).not.toHaveBeenCalled();
});

it("preserves caller type, role, tabindex and ARIA attributes on native buttons", () => {
  const wrapper = mount(MobileNavItem, {
    attrs: {
      type: "submit",
      role: "menuitem",
      tabindex: "2",
      "aria-pressed": "mixed",
      "aria-disabled": "false",
      "data-selected": "caller",
      "aria-label": "Home tab",
    },
    slots: { default: "Home" },
  });
  expect(wrapper.attributes()).toMatchObject({
    type: "submit",
    role: "menuitem",
    tabindex: "2",
    "aria-pressed": "mixed",
    "aria-disabled": "false",
    "data-selected": "caller",
    "aria-label": "Home tab",
  });
});
