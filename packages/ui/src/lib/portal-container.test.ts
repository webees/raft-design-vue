import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { expect, it } from "vitest";
import {
  PortalContainerProvider,
  useOverlayPortalNode,
  usePortalContainer,
  usePortalWindow,
} from "./portal-container";

const describe = (_name: string, run: () => void) => run();

type Captured = {
  container: HTMLElement | null | undefined;
  overlay: HTMLElement | null;
  window: (Window & typeof globalThis) | undefined;
};

function capture(container?: HTMLElement | null) {
  const result = {} as Captured;
  const Probe = defineComponent({
    setup() {
      result.container = usePortalContainer();
      result.overlay = useOverlayPortalNode();
      result.window = usePortalWindow();
      return () => h("div", "probe");
    },
  });
  const wrapper = mount(
    defineComponent({
      setup() {
        if (container === undefined) return () => h(Probe);
        return () => h(PortalContainerProvider, { container }, { default: () => h(Probe) });
      },
    }),
  );
  return { result, wrapper };
}

describe("portal container public helpers", () => {
  it("falls back to the document body without a provider", () => {
    const { result, wrapper } = capture();
    expect(result.container).toBeUndefined();
    expect(result.overlay).toBe(document.body);
    expect(result.window).toBeUndefined();
    wrapper.unmount();
  });

  it("returns the provider node and its window as plain values", () => {
    const container = document.createElement("section");
    const { result, wrapper } = capture(container);
    expect(result.container).toBe(container);
    expect(result.overlay).toBe(container);
    expect(result.window).toBe(window);
    wrapper.unmount();
  });

  it("preserves an explicit null container", () => {
    const { result, wrapper } = capture(null);
    expect(result.container).toBeNull();
    expect(result.overlay).toBeNull();
    expect(result.window).toBeUndefined();
    wrapper.unmount();
  });
});
