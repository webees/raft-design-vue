import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { describe, expect, it, vi } from "vitest";
import { useOverflowTitle } from "./use-overflow-title";

const Host = defineComponent({
  setup() {
    const element = ref<HTMLElement | null>(null);
    const title = ref<string | undefined>("First");
    useOverflowTitle(element, () => title.value);
    return {
      element,
      title,
      setElement: (value: unknown) => {
        element.value = value instanceof HTMLElement ? value : null;
      },
    };
  },
  render() {
    return h("div", { ref: this.setElement }, "Visible label");
  },
});

describe("useOverflowTitle", () => {
  it("updates an explicit title and falls back to measured overflow", async () => {
    const wrapper = mount(Host);
    const element = wrapper.element as HTMLElement;
    vi.spyOn(element, "scrollWidth", "get").mockReturnValue(100);
    vi.spyOn(element, "clientWidth", "get").mockReturnValue(50);
    await nextTick();
    expect(element.title).toBe("First");

    wrapper.vm.title = "Second";
    await nextTick();
    expect(element.title).toBe("Second");

    wrapper.vm.title = undefined;
    await nextTick();
    expect(element.title).toBe("Visible label");
  });
});
