import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import { usePresenceStyle } from "./presence-style";

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const Surface = defineComponent({
  props: { open: { type: Boolean, default: true } },
  setup(props, { expose }) {
    const surface = ref<Element | null>(null);
    usePresenceStyle(() => props.open, surface);
    expose({ surface });
    return () => h("div", { ref: surface, "data-testid": "surface" });
  },
});

describe("usePresenceStyle", () => {
  it("marks an entering surface for two frames", async () => {
    const wrapper = mount(Surface, { props: { open: true } });
    const node = wrapper.get("[data-testid=surface]");
    await nextTick();
    expect(node.attributes("data-presence")).toBe("");
    expect(node.attributes("data-starting-style")).toBe("");

    await nextTick();
    await nextFrame();
    await nextFrame();
    expect(node.attributes("data-starting-style")).toBeUndefined();
  });

  it("holds a closing surface with data-ending-style and releases it", async () => {
    vi.useFakeTimers();
    const wrapper = mount(Surface, { props: { open: true } });
    const node = wrapper.get("[data-testid=surface]");
    await wrapper.setProps({ open: false });
    await nextTick();
    expect(node.attributes("data-ending-style")).toBe("");
    expect(node.attributes("data-starting-style")).toBeUndefined();

    const onAnimationEnd = vi.fn();
    node.element.addEventListener("animationend", onAnimationEnd);
    vi.advanceTimersByTime(500);
    await nextTick();
    expect(node.attributes("data-ending-style")).toBeUndefined();
    expect(onAnimationEnd).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("never marks a surface that mounts closed", async () => {
    const wrapper = mount(Surface, { props: { open: false } });
    const node = wrapper.get("[data-testid=surface]");
    await nextTick();
    expect(node.attributes("data-starting-style")).toBeUndefined();
    expect(node.attributes("data-ending-style")).toBeUndefined();
  });

  it("parses second and millisecond exits and ignores child animation events", async () => {
    const Styled = (transitionDuration: string) =>
      defineComponent({
        props: { open: { type: Boolean, default: true } },
        setup(props) {
          const surface = ref<Element | null>(null);
          usePresenceStyle(() => props.open, surface);
          return () =>
            h("div", {
              ref: surface,
              "data-testid": "surface",
              style: { transitionDuration },
            });
        },
      });
    vi.useFakeTimers();
    const seconds = mount(Styled("0.2s"));
    await seconds.setProps({ open: false });
    await nextTick();
    const node = seconds.get("[data-testid=surface]");
    expect(node.attributes("style")).toContain("--raft-presence-exit: 200ms");
    expect(node.attributes("data-ending-style")).toBe("");
    const child = document.createElement("span");
    node.element.append(child);
    child.dispatchEvent(new Event("animationend", { bubbles: true }));
    await nextTick();
    expect(node.attributes("data-ending-style")).toBe("");
    node.element.dispatchEvent(new Event("animationend"));
    await nextTick();
    expect(node.attributes("data-ending-style")).toBeUndefined();
    seconds.unmount();

    const millis = mount(Styled("150ms"));
    await millis.setProps({ open: false });
    await nextTick();
    expect(millis.get("[data-testid=surface]").attributes("style")).toContain(
      "--raft-presence-exit: 150ms",
    );
    millis.unmount();
    vi.useRealTimers();
  });
});
