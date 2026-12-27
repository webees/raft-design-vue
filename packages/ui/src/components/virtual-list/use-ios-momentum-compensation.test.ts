import { mount } from "@vue/test-utils";
import { defineComponent, h, ref, type Ref } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useIosMomentumCompensation } from "./use-ios-momentum-compensation";

type Api = ReturnType<typeof useIosMomentumCompensation>;
type Wrapper = ReturnType<typeof mount>;

interface Harness {
  api: Api;
  compensationY: Ref<number>;
  itemsEl: HTMLDivElement;
  itemsElRef: Ref<HTMLDivElement | null>;
  listEl: HTMLDivElement;
  listElRef: Ref<HTMLDivElement | null>;
  syncViewport: ReturnType<typeof vi.fn>;
  wrapper: Wrapper;
}

function setupHarness(enabled = true): Harness {
  const listEl = document.createElement("div");
  const itemsEl = document.createElement("div");
  listEl.appendChild(itemsEl);
  document.body.appendChild(listEl);
  const compensationY = ref(0);
  const syncViewport = vi.fn();
  let api!: Api;
  let listElRef!: Ref<HTMLDivElement | null>;
  let itemsElRef!: Ref<HTMLDivElement | null>;
  const Host = defineComponent({
    setup() {
      listElRef = ref<HTMLDivElement | null>(listEl);
      itemsElRef = ref<HTMLDivElement | null>(itemsEl);
      api = useIosMomentumCompensation({
        enabled,
        listElRef,
        itemsElRef,
        syncViewport,
        compensationYRef: compensationY,
      });
      return () => h("div");
    },
  });
  const wrapper = mount(Host);
  return {
    api,
    compensationY,
    itemsEl,
    itemsElRef,
    listEl,
    listElRef,
    syncViewport,
    wrapper,
  };
}

function setMetrics(
  el: HTMLElement,
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
) {
  Object.defineProperty(el, "scrollHeight", { configurable: true, value: scrollHeight });
  Object.defineProperty(el, "clientHeight", { configurable: true, value: clientHeight });
  el.scrollTop = scrollTop;
}

function dispatch(el: EventTarget, type: string) {
  el.dispatchEvent(new Event(type));
}

describe("useIosMomentumCompensation", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("does nothing when disabled or outside a touch session", () => {
    const disabled = setupHarness(false);
    expect(disabled.api.addCompensation(10)).toBe(false);
    dispatch(disabled.listEl, "touchstart");
    expect(disabled.api.addCompensation(10)).toBe(false);
    expect(disabled.compensationY.value).toBe(0);

    const enabled = setupHarness();
    expect(enabled.api.addCompensation(10)).toBe(false);
    expect(enabled.compensationY.value).toBe(0);
  });

  it("compensates during touch, applies the transform and flushes on idle", () => {
    const { api, compensationY, itemsEl, listEl } = setupHarness();
    setMetrics(listEl, 50, 300, 100);
    dispatch(listEl, "touchstart");
    expect(api.addCompensation(10)).toBe(true);
    expect(compensationY.value).toBe(10);
    expect(itemsEl.style.transform).toBe("translateY(-10px)");
    dispatch(listEl, "scroll");
    dispatch(listEl, "touchend");
    vi.advanceTimersByTime(1000);
    expect(compensationY.value).toBe(0);
    expect(itemsEl.style.transform).toBe("");
    expect(listEl.scrollTop).toBe(60);
  });

  it("reschedules the idle flush while the touch is still active", () => {
    const { api, compensationY, listEl } = setupHarness();
    setMetrics(listEl, 50, 300, 100);
    dispatch(listEl, "touchstart");
    api.addCompensation(5);
    vi.advanceTimersByTime(1000);
    expect(compensationY.value).toBe(5);
    dispatch(listEl, "touchend");
    vi.advanceTimersByTime(1000);
    expect(compensationY.value).toBe(0);
  });

  it("flushes at the top and over the bottom boundary", () => {
    const top = setupHarness();
    setMetrics(top.listEl, 0, 300, 100);
    dispatch(top.listEl, "touchstart");
    dispatch(top.listEl, "touchend");
    expect(top.api.addCompensation(5)).toBe(true);
    expect(top.compensationY.value).toBe(0);
    expect(top.listEl.scrollTop).toBe(5);

    const bottom = setupHarness();
    setMetrics(bottom.listEl, 90, 200, 100);
    dispatch(bottom.listEl, "touchstart");
    dispatch(bottom.listEl, "touchend");
    expect(bottom.api.addCompensation(20)).toBe(true);
    expect(bottom.compensationY.value).toBe(0);
    expect(bottom.listEl.scrollTop).toBe(100);
  });

  it("flushes the previous session at the next touch start and suppresses scroll", () => {
    const { api, compensationY, listEl, syncViewport } = setupHarness();
    setMetrics(listEl, 50, 300, 100);
    dispatch(listEl, "touchstart");
    api.addCompensation(10);
    dispatch(listEl, "touchstart");
    expect(compensationY.value).toBe(0);
    expect(listEl.scrollTop).toBe(60);

    expect(api.isScrollSuppressedWithForceRestore(0)).toBe(true);
    expect(listEl.scrollTop).toBe(60);
    expect(api.isScrollSuppressedWithForceRestore(25)).toBe(true);
    expect(listEl.scrollTop).toBe(60);
    vi.advanceTimersByTime(200);
    expect(api.isScrollSuppressedWithForceRestore(0)).toBe(false);
    expect(syncViewport).toHaveBeenCalled();
  });

  it("tolerates missing elements while clamping and applying the transform", () => {
    const { api, compensationY, itemsEl, itemsElRef, listEl, listElRef, wrapper } = setupHarness();
    setMetrics(listEl, 10, 300, 100);
    dispatch(listEl, "touchstart");
    listElRef.value = null;
    itemsElRef.value = null;
    expect(api.addCompensation(20)).toBe(true);
    expect(compensationY.value).toBe(20);
    expect(itemsEl.style.transform).toBe("");
    wrapper.unmount();
  });

  it("restores pending compensation on unmount and clears timers", () => {
    const first = setupHarness();
    setMetrics(first.listEl, 50, 300, 100);
    dispatch(first.listEl, "touchstart");
    first.api.addCompensation(10);
    first.wrapper.unmount();
    expect(first.compensationY.value).toBe(0);
    expect(first.itemsEl.style.transform).toBe("");
    expect(first.listEl.scrollTop).toBe(60);

    const second = setupHarness();
    setMetrics(second.listEl, 50, 300, 100);
    dispatch(second.listEl, "touchstart");
    second.api.addCompensation(10);
    dispatch(second.listEl, "touchstart");
    second.wrapper.unmount();
    vi.advanceTimersByTime(250);
    expect(second.syncViewport).not.toHaveBeenCalled();
  });
});
