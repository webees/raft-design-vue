import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { h, nextTick, ref } from "vue";

import {
  MessageReactionAddButton,
  MessageReactionChip,
  MessageReactionCount,
  MessageReactionErrorIndicator,
  MessageReactionGlyph,
  MessageReactionPickerStatic,
  MessageReactionQuickButton,
  MessageReactionQuickRow,
  MessageReactionTooltipMeta,
  MessageReactionTooltipName,
  MessageReactionTooltipNameText,
  MessageReactionTooltipNames,
  MessageReactionTooltipSeparator,
} from "./message-reaction-parts";

enableAutoUnmount(afterEach);

const animations: { cancel: ReturnType<typeof vi.fn> }[] = [];
const animate = vi.fn(() => {
  const animation = { cancel: vi.fn() };
  animations.push(animation);
  return animation as unknown as Animation;
});

let reducedMotion: MediaQueryList;

beforeEach(() => {
  animations.length = 0;
  animate.mockClear();
  reducedMotion = Object.assign(new EventTarget(), {
    matches: false,
    media: "(prefers-reduced-motion: reduce)",
  }) as MediaQueryList;
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => reducedMotion),
  );
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    writable: true,
    value: animate,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("renders every reaction part, preserving caller classes and slot overrides", () => {
  const cases = [
    [MessageReactionGlyph, "message-reaction-glyph"],
    [MessageReactionErrorIndicator, "message-reaction-error-indicator"],
    [MessageReactionQuickRow, "message-reaction-quick-row"],
    [MessageReactionPickerStatic, "message-reaction-picker-static"],
    [MessageReactionTooltipNames, "message-reaction-tooltip-names"],
    [MessageReactionTooltipName, "message-reaction-tooltip-name"],
    [MessageReactionTooltipNameText, "message-reaction-tooltip-name-text"],
    [MessageReactionTooltipSeparator, "message-reaction-tooltip-separator"],
    [MessageReactionTooltipMeta, "message-reaction-tooltip-meta"],
    [MessageReactionAddButton, "message-reaction-add-button"],
    [MessageReactionQuickButton, "message-reaction-quick-button"],
  ] as const;

  for (const [component, slot] of cases) {
    const defaultWrapper = mount(component, {
      slots: { default: "Content" },
    });
    expect(defaultWrapper.attributes("data-slot")).toBe(slot);
    expect(defaultWrapper.text()).toContain("Content");

    const wrapper = mount(component, {
      attrs: { class: "caller-class", "data-slot": "caller-slot" },
      slots: { default: "Content" },
    });
    expect(wrapper.attributes("data-slot")).toBe("caller-slot");
    expect(wrapper.classes()).toContain("caller-class");
    expect(wrapper.text()).toContain("Content");
  }
});

it("animates numeric count changes and cancels when reduced motion becomes active", async () => {
  const count = ref<number | string>(2);
  const Host = {
    setup: () => () => h(MessageReactionCount, null, { default: () => count.value }),
  };
  const wrapper = mount(Host);
  const node = wrapper.get('[data-slot="message-reaction-count"]').element;

  expect(animate).not.toHaveBeenCalled();
  count.value = 2;
  await nextTick();
  expect(animate).not.toHaveBeenCalled();

  count.value = 3;
  await nextTick();
  expect(animate).toHaveBeenCalledTimes(1);
  expect(wrapper.get('[data-slot="message-reaction-count"]').element).toBe(node);

  count.value = 2;
  await nextTick();
  expect(animate).toHaveBeenCalledTimes(2);
  expect(animations[0]!.cancel).toHaveBeenCalled();

  count.value = "many";
  await nextTick();
  expect(animate).toHaveBeenCalledTimes(2);

  count.value = 4;
  await nextTick();
  expect(animate).toHaveBeenCalledTimes(2);

  reducedMotion = Object.assign(reducedMotion, { matches: true });
  reducedMotion.dispatchEvent(new Event("change"));
  expect(animations[1]!.cancel).toHaveBeenCalled();

  count.value = 5;
  await nextTick();
  expect(animate).toHaveBeenCalledTimes(2);
});

it("skips the animation API when the platform has no Web Animations support", async () => {
  const count = ref(1);
  const Host = {
    setup: () => () => h(MessageReactionCount, null, { default: () => count.value }),
  };
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    writable: true,
    value: undefined,
  });
  mount(Host);
  count.value = 2;
  await nextTick();
  expect(animate).not.toHaveBeenCalled();
});

it("renders string, number and multi-node counts without treating all of them as numeric", async () => {
  const content = ref<unknown>("3");
  const Host = {
    setup: () => () => h(MessageReactionCount, null, { default: () => content.value }),
  };
  const wrapper = mount(Host);
  expect(wrapper.text()).toBe("3");
  expect(wrapper.attributes("data-slot")).toBe("message-reaction-count");

  content.value = [h("span", "1"), h("span", "+")];
  await nextTick();
  expect(wrapper.text()).toBe("1+");
  expect(animate).not.toHaveBeenCalled();
});

it("toggles a reaction chip once, respects caller prevention and exposes its label", async () => {
  const prevented = vi.fn();
  const wrapper = mount(MessageReactionChip, {
    props: { label: "React with heart" },
    attrs: { class: "caller-class", onClick: prevented },
    slots: { default: "♥ 2" },
  });
  const button = wrapper.get("button");
  expect(button.attributes("aria-label")).toBe("React with heart");
  expect(button.attributes("aria-pressed")).toBe("false");
  expect(wrapper.classes()).toContain("caller-class");

  await button.trigger("click");
  expect(wrapper.emitted("update:pressed")?.at(-1)).toEqual([true]);
  expect(wrapper.emitted("pressed-change")?.at(-1)).toEqual([true]);
  await button.trigger("click");
  expect(wrapper.emitted("update:pressed")?.at(-1)).toEqual([false]);

  const blocking = mount(MessageReactionChip, {
    attrs: {
      onClick: (event: MouseEvent) => {
        event.preventDefault();
        prevented(event);
      },
    },
  });
  await blocking.get("button").trigger("click");
  expect(blocking.emitted("update:pressed")).toBeUndefined();
});

it("keeps a controlled chip controlled and disables native activation when requested", async () => {
  const wrapper = mount(MessageReactionChip, {
    props: { pressed: true, disabled: true },
    slots: { default: "♥ 3" },
  });
  expect(wrapper.get("button").attributes("aria-pressed")).toBe("true");
  expect(wrapper.get("button").attributes("disabled")).toBeDefined();
  await wrapper.get("button").trigger("click");
  expect(wrapper.emitted("update:pressed")).toBeUndefined();
});
