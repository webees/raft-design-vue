import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { describe, expect, it, vi } from "vitest";

import { useHoldsFocusable } from "./use-holds-focusable";

const Host = defineComponent({
  setup(_, { slots }) {
    const root = ref<HTMLElement | null>(null);
    const holds = useHoldsFocusable(root);
    return { holds, initial: holds.value, root, slots };
  },
  render() {
    return h("div", { ref: "root" }, this.slots.default?.());
  },
});

describe("useHoldsFocusable", () => {
  it("starts true like upstream and follows focusable descendants", async () => {
    const wrapper = mount(Host, {
      slots: { default: () => h("button", "Go") },
    });
    expect(wrapper.vm.initial).toBe(true);
    await vi.waitFor(() => expect(wrapper.vm.holds).toBe(true));

    const button = wrapper.get("button");
    button.element.setAttribute("disabled", "");
    await vi.waitFor(() => expect(wrapper.vm.holds).toBe(false));

    button.element.removeAttribute("disabled");
    await nextTick();
    await vi.waitFor(() => expect(wrapper.vm.holds).toBe(true));
  });

  it("reports false when the element has no Tab stops", async () => {
    const wrapper = mount(Host);
    await vi.waitFor(() => expect(wrapper.vm.holds).toBe(false));
  });
});
