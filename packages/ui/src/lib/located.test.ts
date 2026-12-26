import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useLocated } from "./located";

afterEach(() => {
  vi.unstubAllGlobals();
});

const Host = defineComponent({
  setup() {
    const request = ref<number | null>(1);
    const active = useLocated(request);
    return { active, request };
  },
  render() {
    return h("i", { "data-active": String(this.active) });
  },
});

describe("useLocated", () => {
  it("cancels both pending frames when another request arrives", async () => {
    let sequence = 0;
    const frames = new Map<number, FrameRequestCallback>();
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      frames.set(++sequence, callback);
      return sequence;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));

    const wrapper = mount(Host);
    await nextTick();
    const [first] = frames.values();
    frames.clear();
    first?.(0);
    expect(frames.size).toBe(1);

    wrapper.vm.request = 2;
    await nextTick();
    expect(frames.size).toBe(1);
  });

  it("clears scheduled work when its scope is disposed", async () => {
    const frames = new Map<number, FrameRequestCallback>();
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      frames.set(frames.size + 1, callback);
      return frames.size;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));

    const wrapper = mount(Host);
    await nextTick();
    expect(frames.size).toBe(1);
    wrapper.unmount();
    expect(frames.size).toBe(0);
  });
});
