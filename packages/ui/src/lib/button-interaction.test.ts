import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, type Slots } from "vue";

import {
  buttonForwardedAttrs,
  useBaseButtonState,
  useButtonInteraction,
  type ButtonInteractionOptions,
} from "./button-interaction";

function keyEvent(
  key: string,
  target: EventTarget,
  currentTarget: EventTarget | null = target,
  overrides: Record<string, unknown> = {},
) {
  const event = new KeyboardEvent("keydown", { key, cancelable: true, bubbles: true });
  Object.defineProperties(event, {
    target: { value: target },
    currentTarget: { value: currentTarget },
    ...overrides,
  });
  return event;
}

function interaction(overrides: Partial<ButtonInteractionOptions> = {}) {
  return useButtonInteraction({
    attrs: {},
    disabled: false,
    nativeButton: false,
    ...overrides,
  });
}

describe("useButtonInteraction", () => {
  it("prevents activation while disabled and respects focusableWhenDisabled", () => {
    const calls = vi.fn();
    const handlers = interaction({
      attrs: { onClick: calls, onKeydown: calls },
      disabled: true,
      focusableWhenDisabled: true,
      stopImmediateOnDisabledClick: true,
    });
    const element = document.createElement("button");
    const enter = keyEvent("Enter", element);
    handlers.onKeydown(enter);
    expect(enter.defaultPrevented).toBe(true);
    const tab = keyEvent("Tab", element);
    handlers.onKeydown(tab);
    expect(tab.defaultPrevented).toBe(false);

    const click = new MouseEvent("click", { cancelable: true });
    const stop = vi.spyOn(click, "stopImmediatePropagation");
    handlers.onClick(click);
    expect(click.defaultPrevented).toBe(true);
    expect(stop).toHaveBeenCalledOnce();

    const pointer = new PointerEvent("pointerdown", { cancelable: true });
    handlers.onPointerdown(pointer);
    expect(pointer.defaultPrevented).toBe(true);
    handlers.onMousedown(new MouseEvent("mousedown"));
    handlers.onKeyup(keyEvent(" ", element));
    expect(calls).not.toHaveBeenCalled();
  });

  it("forwards handlers for enabled buttons and skips mouse handlers when disabled", () => {
    const calls = vi.fn();
    const enabled = interaction({
      attrs: {
        onClick: calls,
        onKeyDown: calls,
        onKeyUp: calls,
        onPointerDown: calls,
        onMouseDown: calls,
      },
      disabled: false,
      nativeButton: true,
    });
    const element = document.createElement("button");
    enabled.onClick(new MouseEvent("click"));
    enabled.onKeydown(keyEvent("Enter", element));
    enabled.onKeyup(keyEvent(" ", element));
    enabled.onPointerdown(new PointerEvent("pointerdown"));
    enabled.onMousedown(new MouseEvent("mousedown"));
    expect(calls).toHaveBeenCalledTimes(5);
    expect(new MouseEvent("click", { cancelable: true }).defaultPrevented).toBe(false);

    const callsDisabled = vi.fn();
    const disabled = interaction({
      attrs: { onMousedown: callsDisabled },
      disabled: true,
    });
    disabled.onMousedown(new MouseEvent("mousedown"));
    expect(callsDisabled).not.toHaveBeenCalled();
  });

  it("activates non-native controls from Enter and Space unless prevented or mismatched", () => {
    const element = document.createElement("div");
    document.body.append(element);
    const clicked = vi.fn();
    element.addEventListener("click", clicked);
    const handlers = interaction();

    const enter = keyEvent("Enter", element);
    handlers.onKeydown(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(clicked).toHaveBeenCalledOnce();

    const prevented = keyEvent("Enter", element);
    prevented.preventDefault();
    handlers.onKeydown(prevented);
    expect(clicked).toHaveBeenCalledOnce();

    const mismatched = keyEvent("Enter", document.body, element);
    handlers.onKeydown(mismatched);
    expect(mismatched.defaultPrevented).toBe(false);

    const ignoredKey = keyEvent("a", element);
    handlers.onKeydown(ignoredKey);
    expect(ignoredKey.defaultPrevented).toBe(false);

    handlers.onKeyup(keyEvent(" ", element));
    expect(clicked).toHaveBeenCalledTimes(2);

    const spacing = keyEvent(" ", element);
    handlers.onKeydown(spacing);
    expect(spacing.defaultPrevented).toBe(true);

    const preventedUp = keyEvent(" ", element);
    preventedUp.preventDefault();
    handlers.onKeyup(preventedUp);
    expect(clicked).toHaveBeenCalledTimes(2);

    element.remove();
  });

  it("navigates real links without synthesizing clicks", () => {
    const link = document.createElement("a");
    link.href = "https://example.com";
    const handlers = interaction();
    const enter = keyEvent("Enter", link);
    handlers.onKeydown(enter);
    expect(enter.defaultPrevented).toBe(false);
    const space = keyEvent(" ", link);
    handlers.onKeydown(space);
    expect(space.defaultPrevented).toBe(true);
  });
});

describe("useBaseButtonState", () => {
  it("derives native button state from props, asChild and slots", () => {
    const explicit = useBaseButtonState({
      props: { nativeButton: false },
      attrs: {},
    });
    expect(explicit.nativeButton.value).toBe(false);
    expect(explicit.role.value).toBe("button");
    expect(explicit.tabindex.value).toBe(0);
    expect(explicit.type.value).toBeUndefined();

    const legacy = useBaseButtonState({ props: { as: "a" }, attrs: {} });
    expect(legacy.nativeButton.value).toBe(false);
    const componentAs = useBaseButtonState({
      props: { as: defineComponent({ render: () => h("button") }) },
      attrs: {},
    });
    expect(componentAs.nativeButton.value).toBe(true);
    const buttonAs = useBaseButtonState({ props: { as: "button" }, attrs: {} });
    expect(buttonAs.type.value).toBe("button");

    const slots = {
      default: () => [h("button", "child"), h("span", "text")],
    } as Slots;
    const asChild = useBaseButtonState({
      props: { asChild: true },
      attrs: {},
      slots,
    });
    expect(asChild.nativeButton.value).toBe(true);
    expect(asChild.role.value).toBeUndefined();

    const asNonButton = useBaseButtonState({
      props: { as: "button", asChild: true },
      attrs: {},
      slots: { default: () => [h("a", { href: "#" }, "link")] },
    });
    expect(asNonButton.nativeButton.value).toBe(false);
    expect(asNonButton.role.value).toBe("button");
  });

  it("honours caller overrides for role, tabindex, aria-disabled and type", () => {
    const attrs = {
      role: "menuitem",
      tabindex: 2,
      tabIndex: 3,
      "aria-disabled": false,
      class: "caller",
      onClick: vi.fn(),
    };
    const native = useBaseButtonState({
      props: { disabled: true },
      attrs,
    });
    expect(native.forwardedAttrs.value.class).toBeUndefined();
    expect(native.forwardedAttrs.value.onClick).toBeUndefined();
    expect(native.forwardedAttrs.value.title).toBeUndefined();
    expect(native.role.value).toBe("menuitem");
    expect(native.tabindex.value).toBe(2);
    expect(native.ariaDisabled.value).toBe(false);
    expect(native.nativeDisabled.value).toBe(true);

    const nonNative = useBaseButtonState({
      props: { nativeButton: false, disabled: true, type: "submit" },
      attrs: { tabIndex: 3, "aria-disabled": undefined },
    });
    expect(nonNative.tabindex.value).toBe(3);
    expect(nonNative.ariaDisabled.value).toBe("true");
    expect(nonNative.type.value).toBe("submit");
    expect(buttonForwardedAttrs({ class: "a", onKeyup: vi.fn(), title: "x" })).toEqual({
      title: "x",
    });
  });
});
