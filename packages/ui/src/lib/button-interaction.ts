import { computed, isVNode, toValue, type Component, type MaybeRefOrGetter, type Slots } from "vue";

import { omitAttrs } from "./attrs";
import { callHandlers } from "./call-handlers";
import { dispatchClickWithModifiers } from "./click-with-modifiers";

export interface ButtonInteractionOptions {
  attrs: Record<string, unknown>;
  disabled: MaybeRefOrGetter<boolean>;
  nativeButton: MaybeRefOrGetter<boolean>;
  focusableWhenDisabled?: MaybeRefOrGetter<boolean>;
  stopImmediateOnDisabledClick?: boolean;
}

const HANDLER_KEYS = [
  "onClick",
  "onKeydown",
  "onKeyDown",
  "onKeyup",
  "onKeyUp",
  "onPointerdown",
  "onPointerDown",
  "onMousedown",
  "onMouseDown",
] as const;

export function buttonForwardedAttrs(attrs: Record<string, unknown>) {
  return omitAttrs(attrs, "class", ...HANDLER_KEYS);
}

function callAttrsHandlers(attrs: Record<string, unknown>, event: Event, ...keys: string[]) {
  for (const key of keys) callHandlers(attrs[key], event);
}

function isLinkElement(element: EventTarget | null) {
  const link = element as { href?: unknown; tagName?: string } | null;
  return link?.tagName === "A" && Boolean(link.href);
}

export function useButtonInteraction(options: ButtonInteractionOptions) {
  const disabled = () => toValue(options.disabled);
  const nativeButton = () => toValue(options.nativeButton);
  const focusableWhenDisabled = () => toValue(options.focusableWhenDisabled ?? false);

  function onKeydown(event: KeyboardEvent) {
    if (disabled()) {
      if (focusableWhenDisabled() && event.key !== "Tab") event.preventDefault();
      return;
    }
    callAttrsHandlers(options.attrs, event, "onKeydown", "onKeyDown");
    if (
      nativeButton() ||
      event.target !== event.currentTarget ||
      (event.key !== "Enter" && event.key !== " ")
    ) {
      return;
    }
    if (isLinkElement(event.currentTarget)) {
      if (event.key === " ") event.preventDefault();
      return;
    }
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (event.key === "Enter" && event.currentTarget) {
      dispatchClickWithModifiers(event.currentTarget as Element, event);
    }
  }

  function onKeyup(event: KeyboardEvent) {
    if (disabled()) return;
    callAttrsHandlers(options.attrs, event, "onKeyup", "onKeyUp");
    if (
      nativeButton() ||
      event.target !== event.currentTarget ||
      event.key !== " " ||
      event.defaultPrevented ||
      !event.currentTarget
    ) {
      return;
    }
    dispatchClickWithModifiers(event.currentTarget as Element, event);
  }

  function onClick(event: MouseEvent) {
    if (disabled()) {
      event.preventDefault();
      if (options.stopImmediateOnDisabledClick) event.stopImmediatePropagation();
      return;
    }
    callHandlers(options.attrs.onClick, event);
  }

  function onPointerdown(event: PointerEvent) {
    if (disabled()) {
      event.preventDefault();
      return;
    }
    callAttrsHandlers(options.attrs, event, "onPointerdown", "onPointerDown");
  }

  function onMousedown(event: MouseEvent) {
    if (!disabled()) callAttrsHandlers(options.attrs, event, "onMousedown", "onMouseDown");
  }

  return { onClick, onKeydown, onKeyup, onPointerdown, onMousedown };
}

export interface BaseButtonProps {
  nativeButton?: boolean;
  focusableWhenDisabled?: boolean;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  as?: string | Component;
  asChild?: boolean;
}

export function useBaseButtonState(options: {
  props: BaseButtonProps;
  attrs: Record<string, unknown>;
  slots?: Slots;
  stopImmediateOnDisabledClick?: boolean;
}) {
  const { props, attrs, slots, stopImmediateOnDisabledClick } = options;
  const forwardedAttrs = computed(() => buttonForwardedAttrs(attrs));
  const nativeButton = computed(() => {
    if (props.nativeButton !== undefined) return props.nativeButton;
    if (props.asChild) {
      const child = slots
        ?.default?.()
        .find((node) => isVNode(node) && typeof node.type !== "symbol");
      if (typeof child?.type === "string") return child.type === "button";
    }
    if (typeof props.as === "string") return props.as === "button";
    if (props.as !== undefined) return true;
    return true;
  });
  const disabled = computed(() => Boolean(props.disabled));
  const focusableWhenDisabled = computed(() => Boolean(props.focusableWhenDisabled));
  const nativeDisabled = computed(
    () => nativeButton.value && disabled.value && !focusableWhenDisabled.value,
  );
  const callerTabindex = computed(
    () => (attrs.tabindex ?? attrs.tabIndex) as string | number | undefined,
  );
  const callerAriaDisabled = computed(() => attrs["aria-disabled"] as string | boolean | undefined);
  const interaction = useButtonInteraction({
    attrs,
    disabled,
    nativeButton,
    focusableWhenDisabled,
    stopImmediateOnDisabledClick,
  });

  return {
    ...interaction,
    forwardedAttrs,
    nativeButton,
    disabled,
    focusableWhenDisabled,
    nativeDisabled,
    type: computed(() => props.type ?? (nativeButton.value ? "button" : undefined)),
    role: computed(() =>
      nativeButton.value
        ? (attrs.role as string | undefined)
        : ((attrs.role as string | undefined) ?? "button"),
    ),
    tabindex: computed(() => {
      if (callerTabindex.value !== undefined) return callerTabindex.value;
      return nativeButton.value || !disabled.value || focusableWhenDisabled.value ? 0 : -1;
    }),
    ariaDisabled: computed(() => {
      if (callerAriaDisabled.value !== undefined) return callerAriaDisabled.value;
      if (
        (nativeButton.value && focusableWhenDisabled.value) ||
        (!nativeButton.value && disabled.value)
      ) {
        return disabled.value ? "true" : "false";
      }
      return undefined;
    }),
  };
}
