import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

import { ButtonSplit, ButtonSplitMain, ButtonSplitMenu, type ButtonSplitSize } from ".";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("ButtonSplit", () => {
  it("coordinates size, disabled state and the shared sticker edge", async () => {
    const disabled = ref(false);
    const loading = ref(false);
    const size = ref<ButtonSplitSize>("md");

    const Host = defineComponent({
      setup() {
        return () =>
          h(
            ButtonSplit,
            {
              disabled: disabled.value,
              class: "caller-group",
              "data-testid": "group",
            },
            () => [
              h(
                ButtonSplitMain,
                { variant: "primary", size: size.value, loading: loading.value },
                () => "Create",
              ),
              h(
                ButtonSplitMenu,
                { variant: "primary", size: size.value, "aria-label": "More ways" },
                () => "More",
              ),
            ],
          );
      },
    });

    const wrapper = mount(Host);
    await nextTick();
    const group = wrapper.get('[role="group"]');
    const main = wrapper.get('[data-split-part="main"]');
    const menu = wrapper.get('[data-split-part="menu"]');

    expect(group.attributes("data-testid")).toBe("group");
    expect(group.classes()).toContain("caller-group");
    expect(group.attributes("data-size")).toBe("md");
    expect(group.attributes("data-sticker-edge")).toBe("");
    expect(main.attributes("data-split-sticker")).toBe("");
    expect(menu.attributes("data-split-sticker")).toBe("");

    size.value = "lg";
    await nextTick();
    expect(group.attributes("data-size")).toBe("lg");

    loading.value = true;
    await nextTick();
    expect(main.attributes("data-split-sticker")).toBe("");
    expect(group.attributes("data-sticker-edge")).toBe("");

    disabled.value = true;
    await nextTick();
    expect(main.attributes("disabled")).toBeDefined();
    expect(menu.attributes("disabled")).toBeDefined();
    expect(group.attributes("data-sticker-edge")).toBeUndefined();
    expect(main.attributes("data-split-sticker")).toBe("");
    expect(menu.attributes("data-split-sticker")).toBe("");
  });

  it("supports standalone menu parts with default injected context", () => {
    const wrapper = mount(ButtonSplitMenu, {
      props: { variant: "warning", size: "lg" },
      attrs: { "data-slot": "standalone-split-menu", class: "caller-menu" },
    });

    expect(wrapper.attributes("data-slot")).toBe("standalone-split-menu");
    expect(wrapper.classes()).toContain("caller-menu");
    expect(wrapper.attributes("data-split-part")).toBe("menu");
    expect(wrapper.find("svg").exists()).toBe(true);
  });

  it("forwards Button props through split parts", () => {
    const wrapper = mount(ButtonSplitMenu, {
      props: {
        type: "submit",
        loading: true,
        loadingLabel: "Opening menu",
      },
      slots: {
        default: () => "More",
      },
    });

    expect(wrapper.element.tagName).toBe("BUTTON");
    expect(wrapper.attributes("type")).toBe("submit");
    expect(
      wrapper.get('[data-slot="button-loading-indicator"]').get('[aria-label="Opening menu"]')
        .element,
    ).toBeInstanceOf(HTMLElement);
  });
});
