import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useSoftKeyboard } from "./use-soft-keyboard";

class Viewport extends EventTarget {
  height = 500;
  offsetTop = 0;
}

function fakeWindow(viewport = new Viewport()) {
  const frames = new Map<number, FrameRequestCallback>();
  let nextFrame = 1;
  const win = {
    document,
    HTMLTextAreaElement,
    HTMLInputElement,
    HTMLElement,
    innerHeight: 800,
    visualViewport: viewport,
    requestAnimationFrame(run: FrameRequestCallback) {
      const id = nextFrame++;
      frames.set(id, run);
      return id;
    },
    cancelAnimationFrame(id: number) {
      frames.delete(id);
    },
  } as unknown as Window & typeof globalThis;
  return {
    win,
    viewport,
    frames,
    flushFrame() {
      const entry = frames.entries().next().value as [number, FrameRequestCallback] | undefined;
      if (!entry) return;
      frames.delete(entry[0]);
      entry[1](0);
    },
  };
}

describe("useSoftKeyboard", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("tracks an editable focus while the visual viewport is short", async () => {
    const { win, viewport, frames, flushFrame } = fakeWindow();
    const active = ref(true);
    let keyboard!: ReturnType<typeof useSoftKeyboard>;
    const Host = defineComponent({
      setup() {
        keyboard = useSoftKeyboard(active, win);
        return () => h("div");
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    expect(frames.size).toBe(1);
    flushFrame();
    await nextTick();
    expect(keyboard.value).toBeNull();

    const input = document.createElement("input");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    const area = document.createElement("textarea");
    const editable = document.createElement("div");
    let contentEditable = true;
    Object.defineProperty(editable, "isContentEditable", {
      get: () => contentEditable,
    });
    document.body.append(input, checkbox, area, editable);
    input.focus();
    input.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await nextTick();
    flushFrame();
    await nextTick();
    expect(keyboard.value).toEqual({ top: 0, height: 500, windowHeight: 800 });

    viewport.offsetTop = 18.6;
    viewport.height = 610.4;
    viewport.dispatchEvent(new Event("resize"));
    flushFrame();
    await nextTick();
    expect(keyboard.value).toEqual({ top: 19, height: 610, windowHeight: 800 });

    checkbox.focus();
    expect(document.activeElement).toBe(checkbox);
    checkbox.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(frames.size).toBe(1);
    flushFrame();
    await nextTick();
    expect(keyboard.value).toBeNull();

    area.focus();
    area.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    flushFrame();
    await nextTick();
    expect(keyboard.value).not.toBeNull();

    contentEditable = false;
    editable.tabIndex = 0;
    editable.focus();
    expect(document.activeElement).toBe(editable);
    editable.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    flushFrame();
    await nextTick();
    expect(keyboard.value).toBeNull();

    viewport.height = 750;
    viewport.dispatchEvent(new Event("scroll"));
    flushFrame();
    await nextTick();
    expect(keyboard.value).toBeNull();

    active.value = false;
    await nextTick();
    expect(keyboard.value).toBeNull();
    active.value = true;
    await nextTick();
    expect(frames.size).toBe(1);
    wrapper.unmount();
  });

  it("releases a previous window when the view getter changes", async () => {
    const first = fakeWindow();
    const firstRemove = vi.spyOn(first.viewport, "removeEventListener");
    const second = fakeWindow(new Viewport());
    const secondAdd = vi.spyOn(second.viewport, "addEventListener");
    const target = ref(first.win);
    const Host = defineComponent({
      setup() {
        useSoftKeyboard(true, () => target.value);
        return () => h("div");
      },
    });
    const wrapper = mount(Host);
    expect(first.frames.size).toBe(1);
    target.value = second.win;
    await nextTick();
    expect(firstRemove).toHaveBeenCalledWith("resize", expect.any(Function));
    expect(first.frames.size).toBe(0);
    expect(secondAdd).toHaveBeenCalledWith("resize", expect.any(Function));
    expect(second.frames.size).toBe(1);
    wrapper.unmount();
  });

  it("stays inert without a visual viewport", () => {
    const win = {
      ...fakeWindow().win,
      visualViewport: null,
    } as unknown as Window & typeof globalThis;
    const Host = defineComponent({
      setup() {
        const result = useSoftKeyboard(true, win);
        return () => h("output", result.value?.height);
      },
    });
    expect(mount(Host).text()).toBe("");
  });

  it("falls back to the ambient window and tolerates a missing window", async () => {
    const active = ref(false);
    let keyboard!: ReturnType<typeof useSoftKeyboard>;
    const Host = defineComponent({
      setup() {
        keyboard = useSoftKeyboard(active);
        return () => h("div");
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    active.value = true;
    await nextTick();
    const ambient = window;
    vi.stubGlobal("window", undefined);
    active.value = false;
    await nextTick();
    active.value = true;
    await nextTick();
    expect(keyboard.value).toBeNull();
    vi.stubGlobal("window", ambient);
    wrapper.unmount();
  });

  it("treats a missing active element as not editable", () => {
    const viewport = new Viewport();
    let frame: FrameRequestCallback | undefined;
    const doc = {
      activeElement: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as Document;
    const win = {
      document: doc,
      HTMLInputElement,
      HTMLTextAreaElement,
      HTMLElement,
      innerHeight: 800,
      visualViewport: viewport,
      requestAnimationFrame: (run: FrameRequestCallback) => {
        frame = run;
        return 1;
      },
      cancelAnimationFrame: vi.fn(),
    } as unknown as Window & typeof globalThis;
    const Host = defineComponent({
      setup() {
        const keyboard = useSoftKeyboard(true, win);
        return () => h("output", keyboard.value?.height ?? "none");
      },
    });
    const wrapper = mount(Host);
    frame?.(0);
    expect(wrapper.text()).toBe("none");
    wrapper.unmount();
  });

  it("skips updates when the viewport geometry has not changed", async () => {
    const { win, viewport, flushFrame } = fakeWindow();
    let keyboard!: ReturnType<typeof useSoftKeyboard>;
    const Host = defineComponent({
      setup() {
        keyboard = useSoftKeyboard(true, win);
        return () => h("div");
      },
    });
    const wrapper = mount(Host);
    const input = document.createElement("input");
    document.body.append(input);
    input.focus();
    input.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await nextTick();
    flushFrame();
    await nextTick();
    expect(keyboard.value).toEqual({ top: 0, height: 500, windowHeight: 800 });

    viewport.dispatchEvent(new Event("resize"));
    flushFrame();
    await nextTick();
    expect(keyboard.value).toEqual({ top: 0, height: 500, windowHeight: 800 });

    viewport.offsetTop = 5;
    viewport.dispatchEvent(new Event("resize"));
    flushFrame();
    await nextTick();
    expect(keyboard.value).toEqual({ top: 5, height: 500, windowHeight: 800 });

    viewport.height = 510;
    viewport.dispatchEvent(new Event("resize"));
    flushFrame();
    await nextTick();
    expect(keyboard.value).toEqual({ top: 5, height: 510, windowHeight: 800 });

    win.innerHeight = 900;
    viewport.dispatchEvent(new Event("resize"));
    flushFrame();
    await nextTick();
    expect(keyboard.value).toEqual({ top: 5, height: 510, windowHeight: 900 });

    viewport.dispatchEvent(new Event("resize"));
    flushFrame();
    await nextTick();
    expect(keyboard.value).toEqual({ top: 5, height: 510, windowHeight: 900 });
    wrapper.unmount();
  });
});
