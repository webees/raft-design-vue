import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";

import { SearchTrigger, SearchTriggerLabel, SearchTriggerShortcut } from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("SearchTrigger", () => {
  it("renders a button with merged content, shortcut and click handling", async () => {
    const onClick = vi.fn();
    const Host = defineComponent({
      render: () =>
        h(
          SearchTrigger,
          {
            class: "caller-trigger",
            "data-testid": "trigger",
            onClick,
          },
          {
            default: () => [
              h("svg", { "data-testid": "icon", "aria-hidden": "true" }),
              h(SearchTriggerLabel, { "data-testid": "label" }, { default: () => "Search Raft" }),
              h(SearchTriggerShortcut, { "data-testid": "shortcut" }, { default: () => "⌘K" }),
            ],
          },
        ),
    });

    const wrapper = mount(Host, { attachTo: document.body });
    const trigger = wrapper.get("button");
    const label = wrapper.get('[data-testid="label"]');
    const shortcut = wrapper.get('[data-testid="shortcut"]');

    expect(trigger.attributes("type")).toBe("button");
    expect(trigger.attributes("data-slot")).toBe("search-trigger");
    expect(trigger.attributes("data-testid")).toBe("trigger");
    expect(trigger.classes()).toContain("caller-trigger");
    expect(trigger.classes()).toContain("border-[1.5px]");
    expect(label.attributes("data-slot")).toBe("search-trigger-label");
    expect(shortcut.attributes("data-slot")).toBe("search-trigger-shortcut");

    await trigger.trigger("click");
    expect(onClick).toHaveBeenCalledOnce();

    wrapper.unmount();
  });

  it("omits the button type when rendered as another element", () => {
    const wrapper = mount(SearchTrigger, {
      props: { as: "div", type: "submit" },
      attrs: { role: "button", "data-slot": "custom-search" },
      slots: { default: "Search" },
    });

    expect(wrapper.element.tagName).toBe("DIV");
    expect(wrapper.attributes("type")).toBeUndefined();
    expect(wrapper.attributes("role")).toBe("button");
    expect(wrapper.attributes("data-slot")).toBe("custom-search");
  });
});
