import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import {
  ListRowAccordion,
  ListRowAccordionItem,
  ListRowAccordionPanel,
  ListRowAccordionTrigger,
  ListRowBody,
  ListRowTitle,
} from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("ListRowAccordion", () => {
  it("connects heading, trigger and panel while emitting disclosure changes", async () => {
    const onUpdate = vi.fn();
    const Host = defineComponent({
      render: () =>
        h(
          ListRowAccordion,
          {
            defaultValue: "computer",
            "data-testid": "group",
            "onUpdate:modelValue": onUpdate,
          },
          {
            default: () =>
              h(
                ListRowAccordionItem,
                { value: "computer", "data-testid": "item" },
                {
                  default: () => [
                    h(
                      ListRowAccordionTrigger,
                      { headingLevel: 3, "data-testid": "trigger" },
                      {
                        default: () =>
                          h(ListRowBody, null, {
                            default: () => h(ListRowTitle, null, { default: () => "Computer" }),
                          }),
                      },
                    ),
                    h(
                      ListRowAccordionPanel,
                      { "data-testid": "panel" },
                      { default: () => h("span", { "data-testid": "content" }, "Online") },
                    ),
                  ],
                },
              ),
          },
        ),
    });

    const wrapper = mount(Host, { attachTo: document.body });
    const group = wrapper.get('[data-testid="group"]');
    const trigger = wrapper.get('[data-testid="trigger"]');
    const panel = wrapper.get('[data-testid="panel"]');

    expect(group.attributes("data-slot")).toBe("list-row-group");
    expect(group.classes()).toContain("rounded-container");
    expect(trigger.element.parentElement?.tagName).toBe("H3");
    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(panel.attributes("role")).toBe("region");
    expect(panel.text()).toContain("Online");

    await trigger.trigger("click");
    await nextTick();
    expect(onUpdate).toHaveBeenCalledWith(undefined);
    expect(trigger.attributes("aria-expanded")).toBe("false");

    wrapper.unmount();
    expect(document.body.querySelector('[data-testid="group"]')).toBeNull();
  });

  it("supports multiple expanded rows and custom data-slot values", async () => {
    const Host = defineComponent({
      render: () =>
        h(
          ListRowAccordion,
          {
            multiple: true,
            defaultValue: ["a"],
            "data-slot": "settings-rows",
            class: "caller-group",
          },
          {
            default: () =>
              ["a", "b"].map((value) =>
                h(
                  ListRowAccordionItem,
                  { value },
                  {
                    default: () => [
                      h(
                        ListRowAccordionTrigger,
                        { "data-testid": `${value}-trigger` },
                        { default: () => value },
                      ),
                      h(
                        ListRowAccordionPanel,
                        { "data-testid": `${value}-panel` },
                        { default: () => value },
                      ),
                    ],
                  },
                ),
              ),
          },
        ),
    });

    const wrapper = mount(Host, { attachTo: document.body });
    const group = wrapper.get('[data-slot="settings-rows"]');
    expect(group.classes()).toContain("caller-group");

    await wrapper.get('[data-testid="b-trigger"]').trigger("click");
    await nextTick();

    expect(wrapper.get('[data-testid="a-trigger"]').attributes("aria-expanded")).toBe("true");
    expect(wrapper.get('[data-testid="b-trigger"]').attributes("aria-expanded")).toBe("true");

    wrapper.unmount();
  });
});
