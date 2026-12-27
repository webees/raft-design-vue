import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cdp } from "vitest/browser";
import { defineComponent, h, nextTick, ref, type PropType } from "vue";

import "../../styles.css";
import { isChromium } from "../../test/browser-engine";
import PullToRefreshIndicator from "./PullToRefreshIndicator.vue";
import {
  PULL_TO_REFRESH_DAMPING,
  PULL_TO_REFRESH_HOLD_DISTANCE,
  PULL_TO_REFRESH_SNAP_BACK_MS,
  PULL_TO_REFRESH_THRESHOLD,
} from "./pull-to-refresh-gesture";
import {
  PULL_TO_REFRESH_POINTER_QUERY,
  usePullToRefresh,
  type PullToRefreshPlatform,
} from "./use-pull-to-refresh";

const mounted: VueWrapper[] = [];
let coarse = true;

beforeEach(() => {
  coarse = true;
  const original = window.matchMedia.bind(window);
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => {
    if (query !== PULL_TO_REFRESH_POINTER_QUERY) return original(query);
    return {
      matches: coarse,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    } as MediaQueryList;
  });
});

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

const PAST = Math.ceil(PULL_TO_REFRESH_THRESHOLD / PULL_TO_REFRESH_DAMPING) + 10;
const SHORT = Math.floor(PULL_TO_REFRESH_THRESHOLD / PULL_TO_REFRESH_DAMPING) - 10;

const Page = defineComponent({
  props: {
    disabled: Boolean,
    onRefresh: {
      type: Function as PropType<() => Promise<unknown>>,
      required: true,
    },
    platform: String as PropType<PullToRefreshPlatform>,
  },
  setup(props) {
    const scroller = ref<HTMLDivElement | null>(null);
    const onRefresh = props.onRefresh as () => Promise<unknown>;
    const pull = usePullToRefresh(scroller, {
      onRefresh: () => onRefresh(),
      disabled: () => props.disabled ?? false,
      platform: () => props.platform,
    });

    return () =>
      h(
        "div",
        {
          ref: scroller,
          "data-testid": "scroller",
          style: "height:300px;overflow-y:auto",
        },
        [
          h(PullToRefreshIndicator, {
            pull: pull.value,
            label: "Refreshing…",
            "data-testid": "indicator",
          }),
          h("div", { "data-testid": "row", style: "height:600px" }, "Saved message"),
          h("input", { "data-testid": "field", "aria-label": "Filter" }),
          h(
            "div",
            { "data-testid": "handle", "data-pull-to-refresh-ignore": "", style: "height:48px" },
            "Drag handle",
          ),
        ],
      );
  },
});

async function setup(
  options: {
    disabled?: boolean;
    onRefresh?: () => Promise<unknown>;
    platform?: PullToRefreshPlatform;
  } = {},
) {
  const onRefresh = vi.fn(options.onRefresh ?? (() => Promise.resolve()));
  const wrapper = mount(Page, {
    attachTo: document.body,
    props: {
      disabled: options.disabled,
      onRefresh,
      platform: options.platform,
    },
  });
  mounted.push(wrapper);
  await nextTick();
  const host = wrapper.element as HTMLElement;
  return {
    wrapper,
    onRefresh,
    scroller: host,
    indicator: host.querySelector<HTMLElement>('[data-testid="indicator"]')!,
    row: host.querySelector<HTMLElement>('[data-testid="row"]')!,
    field: host.querySelector<HTMLElement>('[data-testid="field"]')!,
    handle: host.querySelector<HTMLElement>('[data-testid="handle"]')!,
  };
}

async function touch(target: Element, type: "touchstart" | "touchmove" | "touchend", y: number) {
  const point = new Touch({ identifier: 0, target, clientX: 40, clientY: y });
  const touches = type === "touchend" ? [] : [point];
  const event = new TouchEvent(type, {
    touches,
    targetTouches: touches,
    changedTouches: [point],
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  await nextTick();
  return event;
}

async function pullBy(target: Element, travel: number) {
  await touch(target, "touchstart", 100);
  for (let y = 100; y < 100 + travel; y += 20) await touch(target, "touchmove", y);
  return touch(target, "touchmove", 100 + travel);
}

const height = (element: HTMLElement) => element.getBoundingClientRect().height;
const settle = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
const snapBack = () => settle(PULL_TO_REFRESH_SNAP_BACK_MS + 100);

async function sampleFrames(read: () => number) {
  const samples: number[] = [];
  const until = performance.now() + PULL_TO_REFRESH_SNAP_BACK_MS + 100;
  await new Promise<void>((resolve) => {
    const frame = () => {
      samples.push(read());
      if (performance.now() < until) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
  return samples;
}

function expectMonotonicDown(samples: number[]) {
  for (let index = 1; index < samples.length; index += 1) {
    expect(samples[index]).toBeLessThanOrEqual(samples[index - 1]! + 0.01);
  }
}

describe.skipIf(!isChromium)("PullToRefresh in Chromium", () => {
  it("pulls past the threshold, prevents native scrolling, refreshes, and moves content", async () => {
    const { onRefresh, indicator, row, scroller } = await setup();
    expect(window.matchMedia(PULL_TO_REFRESH_POINTER_QUERY).matches).toBe(true);
    expect(
      scroller.ownerDocument.defaultView?.matchMedia(PULL_TO_REFRESH_POINTER_QUERY).matches,
    ).toBe(true);
    expect(scroller.style.overscrollBehaviorY).toBe("contain");
    const rowTop = row.getBoundingClientRect().top;

    expect(scroller.scrollTop).toBe(0);
    const move = await pullBy(row, PAST);

    expect(move.defaultPrevented).toBe(true);
    expect(indicator.dataset.state).toBe("pulling");
    expect(height(indicator)).toBeGreaterThanOrEqual(PULL_TO_REFRESH_THRESHOLD);
    expect(row.getBoundingClientRect().top - rowTop).toBeCloseTo(height(indicator), 0);
    expect(getComputedStyle(scroller).overscrollBehaviorY).toBe("contain");

    await touch(row, "touchend", 100 + PAST);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("springs back an unarmed pull without refreshing", async () => {
    const { onRefresh, indicator, row } = await setup();

    await pullBy(row, SHORT);
    expect(indicator.dataset.state).toBe("pulling");

    await touch(row, "touchend", 100 + SHORT);
    await settle(400);

    expect(onRefresh).not.toHaveBeenCalled();
    expect(indicator.dataset.state).toBe("idle");
    expect(height(indicator)).toBe(0);
  });

  it("latches on iOS and holds the indicator and live announcement until settlement", async () => {
    let finish: () => void = () => {};
    const { onRefresh, indicator, row } = await setup({
      onRefresh: () => new Promise<void>((resolve) => (finish = resolve)),
    });

    await pullBy(row, PAST);
    const back = await touch(row, "touchmove", 100 + 40);
    expect(back.defaultPrevented).toBe(true);
    expect(height(indicator)).toBeLessThan(PULL_TO_REFRESH_THRESHOLD);

    await touch(row, "touchend", 100 + 40);
    await settle(400);

    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(indicator.dataset.state).toBe("refreshing");
    expect(height(indicator)).toBeCloseTo(PULL_TO_REFRESH_HOLD_DISTANCE, 0);
    expect(indicator.querySelector('[role="status"]')?.textContent).toBe("Refreshing…");

    await pullBy(row, PAST);
    await touch(row, "touchend", 100 + PAST);
    expect(onRefresh).toHaveBeenCalledTimes(1);

    finish();
    await nextTick();
    await settle(400);
    expect(indicator.dataset.state).toBe("idle");
    expect(indicator.querySelector('[role="status"]')?.textContent).toBe("");
  });

  it("uses Android haptics and no latch", async () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    try {
      const { onRefresh, indicator, row } = await setup({
        platform: "android",
        onRefresh: () => new Promise(() => {}),
      });

      const rowTop = row.getBoundingClientRect().top;
      await pullBy(row, SHORT);
      expect(vibrate).not.toHaveBeenCalled();
      await touch(row, "touchmove", 100 + PAST);
      expect(vibrate).toHaveBeenCalledTimes(1);
      expect(vibrate).toHaveBeenCalledWith(10);
      expect(indicator.dataset.platform).toBe("android");
      expect(height(indicator)).toBe(0);
      expect(row.getBoundingClientRect().top).toBe(rowTop);

      await touch(row, "touchmove", 100 + SHORT);
      expect(indicator.dataset.state).toBe("pulling");
      await touch(row, "touchend", 100 + SHORT);
      await nextTick();
      expect(onRefresh).not.toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(navigator, "vibrate");
    }
  });

  it("snaps down to the hold height and then zero without overshoot", async () => {
    let finish: () => void = () => {};
    const { indicator, row } = await setup({
      onRefresh: () => new Promise<void>((resolve) => (finish = resolve)),
    });
    await pullBy(row, PAST + 60);
    expect(height(indicator)).toBeGreaterThan(PULL_TO_REFRESH_HOLD_DISTANCE);

    await touch(row, "touchend", 100 + PAST + 60);
    const toHold = await sampleFrames(() => height(indicator));
    expectMonotonicDown(toHold);
    expect(Math.min(...toHold)).toBeGreaterThanOrEqual(PULL_TO_REFRESH_HOLD_DISTANCE - 0.01);
    expect(toHold.at(-1)).toBeCloseTo(PULL_TO_REFRESH_HOLD_DISTANCE, 1);
    expect(
      toHold.some((value) => value > PULL_TO_REFRESH_HOLD_DISTANCE + 1 && value < toHold[0]! - 1),
    ).toBe(true);

    finish();
    const toZero = await sampleFrames(() => height(indicator));
    expectMonotonicDown(toZero);
    expect(Math.min(...toZero)).toBeGreaterThanOrEqual(0);
    expect(toZero.at(-1)).toBe(0);
  });

  it("draws Material progress with armed opacity and scales it out after refresh", async () => {
    let finish: () => void = () => {};
    const { onRefresh, indicator, row } = await setup({
      platform: "android",
      onRefresh: () => new Promise<void>((resolve) => (finish = resolve)),
    });
    const surface = indicator.querySelector<HTMLElement>('[data-slot="pull-to-refresh-surface"]')!;
    const arcOpacity = () =>
      Number(getComputedStyle(indicator.querySelector("g")!).opacity.replace(/^$/, "1"));

    await pullBy(row, SHORT);
    expect(indicator.querySelector('[data-slot="spinner"]')).toBeNull();
    expect(surface.getBoundingClientRect().width).toBe(40);
    expect(getComputedStyle(surface).borderRadius).not.toBe("0px");
    expect(indicator.querySelector("[data-material-arrow]")).not.toBeNull();
    await settle(250);
    const before = arcOpacity();

    await touch(row, "touchmove", 100 + PAST);
    await settle(250);
    const armed = arcOpacity();

    await touch(row, "touchmove", 100 + SHORT);
    await settle(250);
    const disarmed = arcOpacity();
    expect(before).toBeCloseTo(0.3, 2);
    expect(armed).toBe(1);
    expect(disarmed).toBeCloseTo(0.3, 2);

    await touch(row, "touchmove", 100 + PAST);
    await touch(row, "touchend", 100 + PAST);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    await snapBack();
    const spinning = indicator.querySelector("[data-material-indeterminate]")!;
    const disc = surface.getBoundingClientRect();
    const arc = spinning.getBoundingClientRect();
    expect(arc.left).toBeGreaterThanOrEqual(disc.left);
    expect(arc.right).toBeLessThanOrEqual(disc.right);
    expect(arc.top).toBeGreaterThanOrEqual(disc.top);
    expect(arc.bottom).toBeLessThanOrEqual(disc.bottom);
    const center = () => {
      const box = surface.getBoundingClientRect();
      return box.top + box.height / 2;
    };
    const heldCenter = center();

    finish();
    await vi.waitFor(() => expect(surface.dataset.exit).toBe("finish"));
    expect(indicator.querySelector("[data-material-indeterminate]")).not.toBeNull();
    const scales = await sampleFrames(() => surface.getBoundingClientRect().width / 40);
    expectMonotonicDown(scales);
    expect(scales.at(-1)).toBe(0);
    expect(scales.some((value) => value > 0.05 && value < 0.95)).toBe(true);
    expect(center()).toBeCloseTo(heldCenter, 0);
    await settle(50);
    expect(indicator.querySelector("[data-material-indeterminate]")).toBeNull();
  });

  it("does not start below the top, in ignored fields, while disabled, or on a fine pointer", async () => {
    const belowTop = await setup();
    belowTop.scroller.scrollTop = 40;
    const blockedMove = await pullBy(belowTop.row, PAST);
    await touch(belowTop.row, "touchend", 100 + PAST);
    expect(blockedMove.defaultPrevented).toBe(false);
    expect(belowTop.indicator.dataset.state).toBe("idle");
    expect(belowTop.onRefresh).not.toHaveBeenCalled();
    belowTop.wrapper.unmount();
    mounted.pop();

    const ignored = await setup();
    for (const target of [ignored.field, ignored.handle]) {
      const move = await pullBy(target, PAST);
      await touch(target, "touchend", 100 + PAST);
      expect(move.defaultPrevented).toBe(false);
    }
    expect(ignored.indicator.dataset.state).toBe("idle");
    expect(ignored.onRefresh).not.toHaveBeenCalled();
    ignored.wrapper.unmount();
    mounted.pop();

    const disabled = await setup({ disabled: true });
    await pullBy(disabled.row, PAST);
    await touch(disabled.row, "touchend", 100 + PAST);
    expect(disabled.onRefresh).not.toHaveBeenCalled();
    expect(disabled.scroller.style.overscrollBehaviorY).toBe("");
    disabled.wrapper.unmount();
    mounted.pop();

    coarse = false;
    const mouse = await setup();
    await pullBy(mouse.row, PAST);
    await touch(mouse.row, "touchend", 100 + PAST);
    expect(mouse.onRefresh).not.toHaveBeenCalled();
    expect(mouse.indicator.dataset.state).toBe("idle");
  });

  it("cancels an armed pull on context menu and restores listeners on unmount", async () => {
    const { wrapper, onRefresh, indicator, row, scroller } = await setup();

    await pullBy(row, PAST);
    row.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    await nextTick();
    expect(indicator.dataset.state).toBe("idle");
    await touch(row, "touchend", 100 + PAST);
    expect(onRefresh).not.toHaveBeenCalled();
    expect(scroller.style.overscrollBehaviorY).toBe("contain");

    wrapper.unmount();
    mounted.pop();
    expect(scroller.style.overscrollBehaviorY).toBe("");
    await pullBy(row, PAST);
    await touch(row, "touchend", 100 + PAST);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("removes the indicator transition when reduced motion is requested", async () => {
    const session = cdp();
    await session.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    try {
      const { indicator, row } = await setup();
      await pullBy(row, PAST);
      expect(getComputedStyle(indicator).transitionProperty).toBe("none");
    } finally {
      await session.send("Emulation.setEmulatedMedia", { features: [] });
    }
  });
});
