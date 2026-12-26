import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it, vi } from "vitest";
import PickerTriggerButton from "./PickerTriggerButton.vue";

describe("PickerTriggerButton", () => {
  it("renders an outlined filter trigger at 32px", () => {
    const wrapper = mount(PickerTriggerButton, { slots: { default: () => "Channel" } });
    const button = wrapper.find("[data-slot='picker-trigger-button']");
    expect(button.element.tagName).toBe("BUTTON");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("data-slot")).toBe("picker-trigger-button");
    expect(button.attributes("tabindex")).toBe("0");
    expect(button.classes()).toContain("h-control-small");
    expect(button.classes()).toContain("inset-ring-line-seam");
    expect(wrapper.text()).toBe("Channel");
  });

  it("fills an applied filter and marks an invalid trigger", () => {
    const wrapper = mount(PickerTriggerButton, {
      props: { hasValue: true, invalid: true },
      slots: { default: () => "#launch-week" },
    });
    const button = wrapper.find("[data-slot='picker-trigger-button']");
    expect(button.attributes("data-has-value")).toBe("");
    expect(button.attributes("data-invalid")).toBe("");
    expect(button.classes()).toContain("data-has-value:bg-info-soft");
  });

  it("forwards disabled and the caller class", () => {
    const wrapper = mount(PickerTriggerButton, {
      props: { disabled: true, class: "gap-2" },
      slots: { default: () => "Assignee" },
    });
    const button = wrapper.find("[data-slot='picker-trigger-button']");
    expect(button.attributes("disabled")).toBeDefined();
    expect(button.attributes("data-disabled")).toBe("");
    expect(button.classes()).toContain("gap-2");
  });

  it("supports upstream data attributes and lets composed triggers override data-slot", () => {
    const wrapper = mount(PickerTriggerButton, {
      attrs: { "data-has-value": "", "data-invalid": "", "data-slot": "caller-slot" },
      slots: { default: () => "Status" },
    });
    expect(wrapper.attributes("data-has-value")).toBe("");
    expect(wrapper.attributes("data-invalid")).toBe("");
    expect(wrapper.attributes("data-slot")).toBe("caller-slot");
  });

  it("renders a non-native button with keyboard activation and caller overrides", async () => {
    const onClick = vi.fn();
    const wrapper = mount(PickerTriggerButton, {
      props: { as: "div" },
      attrs: { onClick, "aria-label": "Open filter" },
      slots: { default: () => "Channel" },
    });
    const button = wrapper.find('[data-slot="picker-trigger-button"]');
    expect(button.element.tagName).toBe("DIV");
    expect(button.attributes("role")).toBe("button");
    expect(button.attributes("tabindex")).toBe("0");
    expect(button.attributes("type")).toBeUndefined();
    expect(button.attributes("aria-label")).toBe("Open filter");

    await button.trigger("keydown", { key: "Enter" });
    expect(onClick).toHaveBeenCalledTimes(1);

    await button.trigger("keydown", { key: " " });
    expect(onClick).toHaveBeenCalledTimes(1);
    await button.trigger("keyup", { key: " " });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("disables a focusable native button without firing its handlers", async () => {
    const onClick = vi.fn();
    const wrapper = mount(PickerTriggerButton, {
      props: { disabled: true, focusableWhenDisabled: true },
      attrs: { onClick },
      slots: { default: () => "Channel" },
    });
    const button = wrapper.find("[data-slot='picker-trigger-button']");
    expect(button.attributes("disabled")).toBeUndefined();
    expect(button.attributes("aria-disabled")).toBe("true");
    expect(button.attributes("tabindex")).toBe("0");
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    const tab = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    button.element.dispatchEvent(enter);
    button.element.dispatchEvent(tab);
    expect(enter.defaultPrevented).toBe(true);
    expect(tab.defaultPrevented).toBe(false);
    await button.trigger("click");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("uses a span child as a non-native button with as-child", async () => {
    const wrapper = mount(PickerTriggerButton, {
      props: { asChild: true, disabled: true },
      slots: { default: () => h("span", "Channel") },
    });
    const button = wrapper.find("[data-slot='picker-trigger-button']");
    expect(button.element.tagName).toBe("SPAN");
    expect(button.attributes("role")).toBe("button");
    expect(button.attributes("aria-disabled")).toBe("true");
    expect(button.attributes("tabindex")).toBe("-1");
    expect(button.attributes("disabled")).toBeUndefined();
  });
});
