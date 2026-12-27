import { mount } from "@vue/test-utils";
import { computed, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useTrackFit } from "./use-track-fit";

const Host = defineComponent({
  props: {
    mode: { type: String, default: undefined },
    show: { type: Boolean, default: true },
  },
  setup(props) {
    const track = ref<HTMLElement | null>(null);
    const overflowing = ref(false);
    useTrackFit(
      track,
      computed(() => props.mode),
      overflowing,
    );
    return { track, overflowing };
  },
  render() {
    if (!this.show) return h("div");
    return h("section", { "data-testid": "container" }, [
      h(
        "div",
        {
          ref: (el: unknown) => {
            (this as unknown as { track: HTMLElement | null }).track = el as HTMLElement;
          },
          "data-testid": "track",
          "data-slot": "segmented-control",
        },
        [
          h("span", { "data-slot": "segmented-control-item", "data-testid": "seg-a" }),
          h("span", { "data-slot": "segmented-control-item", "data-testid": "seg-b" }),
          h("span", { "data-slot": "segmented-control-label", "data-testid": "label" }),
        ],
      ),
    ]);
  },
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = "";
  document.documentElement.style.fontSize = "";
});

describe("useTrackFit", () => {
  it("uses measurement modes, container queries and the warning path", async () => {
    const callbacks: Array<() => void> = [];
    class FakeResizeObserver {
      constructor(callback: () => void) {
        callbacks.push(callback);
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    document.documentElement.style.fontSize = "16px";

    const wrapper = mount(Host, { props: { mode: "160px" }, attachTo: document.body });
    const track = wrapper.get("[data-testid=track]").element as HTMLElement;
    expect(track.hasAttribute("data-icons-only")).toBe(false);

    const container = wrapper.get("[data-testid=container]").element as HTMLElement;
    container.style.paddingLeft = "0px";
    container.style.paddingRight = "0px";
    Object.defineProperty(container, "clientWidth", { configurable: true, value: 100 });
    callbacks.at(-1)?.();
    expect(track.hasAttribute("data-icons-only")).toBe(true);
    expect(warn).not.toHaveBeenCalled();

    await wrapper.setProps({ mode: "1rem" });
    expect(track.hasAttribute("data-icons-only")).toBe(false);

    container.style.fontSize = "10px";
    await wrapper.setProps({ mode: "1em" });
    expect(track.hasAttribute("data-icons-only")).toBe(false);

    await wrapper.setProps({ mode: "bogus" });
    expect(warn).toHaveBeenCalledOnce();
    expect(track.hasAttribute("data-icons-only")).toBe(false);

    const cancel = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    vi.spyOn(window, "requestAnimationFrame").mockReturnValue(42);
    callbacks.at(-1)?.();
    await wrapper.setProps({ mode: "auto" });
    expect(cancel).toHaveBeenCalledWith(42);
    wrapper.unmount();
  });

  it("measures auto fits, overflowing segments and label overflow", async () => {
    const callbacks: Array<() => void> = [];
    class FakeResizeObserver {
      constructor(callback: () => void) {
        callbacks.push(callback);
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);

    const wrapper = mount(Host, { props: { mode: "auto" }, attachTo: document.body });
    const track = wrapper.get("[data-testid=track]").element as HTMLElement;
    const first = wrapper.get("[data-testid=seg-a]").element as HTMLElement;
    const second = wrapper.get("[data-testid=seg-b]").element as HTMLElement;
    const label = wrapper.get("[data-testid=label]").element as HTMLElement;
    track.style.paddingLeft = "0px";
    track.style.paddingRight = "0px";
    first.getBoundingClientRect = () => ({ left: 0, right: 50, width: 50 }) as DOMRect;
    second.getBoundingClientRect = () => ({ left: 50, right: 100, width: 50 }) as DOMRect;
    Object.defineProperty(track, "clientWidth", { configurable: true, value: 100 });
    Object.defineProperty(label, "scrollWidth", { configurable: true, value: 100 });
    Object.defineProperty(label, "clientWidth", { configurable: true, value: 50 });

    await nextTick();
    callbacks.at(-1)?.();
    expect(track.hasAttribute("data-icons-only")).toBe(true);

    Object.defineProperty(label, "scrollWidth", { configurable: true, value: 50 });
    callbacks.at(-1)?.();
    expect(track.hasAttribute("data-icons-only")).toBe(false);

    Object.defineProperty(track, "clientWidth", { configurable: true, value: 50 });
    callbacks.at(-1)?.();
    expect(track.hasAttribute("data-icons-only")).toBe(true);
    wrapper.unmount();
  });

  it("stays inert without an element, a parent or an observer constructor", async () => {
    const callbacks: Array<() => void> = [];
    class FakeResizeObserver {
      constructor(callback: () => void) {
        callbacks.push(callback);
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);

    const detached = mount(Host, { props: { mode: "160px" } });
    const detachWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(detached.get("[data-testid=track]").attributes("data-icons-only")).toBeUndefined();
    await detached.setProps({ mode: "bogus" });
    expect(detached.get("[data-testid=track]").attributes("data-icons-only")).toBeUndefined();
    detached.getComponent(Host).vm.$el.setAttribute("data-icons-only", "");
    await detached.setProps({ show: false });
    expect(detached.find("[data-testid=track]").exists()).toBe(false);
    detached.unmount();
    detachWarn.mockRestore();

    vi.stubGlobal("ResizeObserver", undefined);
    const inert = mount(Host, { props: { mode: "160px" } });
    const track = inert.get("[data-testid=track]").element as HTMLElement;
    track.setAttribute("data-icons-only", "");
    await inert.setProps({ mode: "auto" });
    expect(track.hasAttribute("data-icons-only")).toBe(false);
    inert.unmount();
  });
});
