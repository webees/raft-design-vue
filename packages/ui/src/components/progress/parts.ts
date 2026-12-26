import {
  Comment,
  Fragment,
  Text,
  defineComponent,
  h,
  isVNode,
  mergeProps,
  onBeforeUnmount,
  useId,
  watch,
} from "vue";

import { recipePart } from "../../lib/slot-part";
import { progressStateAttributes, useProgress } from "./progress-context";
import { progress } from "./progress.recipe";

const part = (
  name: string,
  tag: string,
  dataSlot: string,
  slot: "header" | "label" | "track" | "value",
) => recipePart(`Raft${name}`, tag, dataSlot, (className) => progress()[slot]({ className }));

export const ProgressHeader = part("ProgressHeader", "div", "progress-header", "header");

const classProp = { class: { type: String, default: undefined } } as const;

function partAttrs(
  status: ReturnType<typeof useProgress>["status"]["value"],
  attrs: Record<string, unknown>,
  dataSlot: string,
  className: string | undefined,
  extra: Record<string, unknown> = {},
) {
  const { class: _class, ...rest } = attrs;
  return mergeProps(
    progressStateAttributes(status),
    {
      ...extra,
      "data-slot": (attrs["data-slot"] as string | undefined) ?? dataSlot,
      class: className,
    },
    rest,
  );
}

export const ProgressTrack = defineComponent({
  name: "RaftProgressTrack",
  inheritAttrs: false,
  props: classProp,
  setup(props, { attrs, slots }) {
    const { status } = useProgress();
    return () => {
      const { class: attrClass } = attrs;
      const className = progress().track({
        className: (attrClass ?? props.class) as string | undefined,
      });
      return h(
        "div",
        partAttrs(status.value, attrs, "progress-track", className),
        slots.default?.(),
      );
    };
  },
});

export const ProgressLabel = defineComponent({
  name: "RaftProgressLabel",
  inheritAttrs: false,
  props: classProp,
  setup(props, { attrs, slots }) {
    const { registerLabel, status } = useProgress();
    const fallbackId = useId();
    const resolvedId = () => (attrs.id as string | undefined) ?? fallbackId;
    let unregister: (() => void) | undefined;

    const syncLabel = () => {
      unregister?.();
      unregister = undefined;
      const id = resolvedId();
      if (id) unregister = registerLabel(id);
    };
    watch(() => attrs.id, syncLabel, { immediate: true });
    onBeforeUnmount(() => unregister?.());

    return () => {
      const { class: attrClass } = attrs;
      const className = progress().label({
        className: (attrClass ?? props.class) as string | undefined,
      });
      return h(
        "span",
        partAttrs(status.value, attrs, "progress-label", className, {
          id: resolvedId(),
          role: "presentation",
        }),
        slots.default?.(),
      );
    };
  },
});

function hasContent(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasContent);
  if (isVNode(value)) {
    if (value.type === Comment || value.type === Text) {
      return Boolean(String(value.children ?? "").trim());
    }
    if (value.type === Fragment) return hasContent(value.children);
    return true;
  }
  return value != null && typeof value !== "boolean" && String(value).trim() !== "";
}

export const ProgressValue = defineComponent({
  name: "RaftProgressValue",
  inheritAttrs: false,
  props: classProp,
  setup(props, { attrs, slots }) {
    const { formattedValue, status, value } = useProgress();
    return () => {
      const { class: attrClass, ...rest } = attrs;
      const indeterminate = status.value === "indeterminate";
      const slotContent = slots.default?.({
        formattedValue: indeterminate ? "indeterminate" : formattedValue.value,
        value: value.value,
      });
      const displayValue = indeterminate ? undefined : formattedValue.value;
      return h(
        "span",
        mergeProps(
          progressStateAttributes(status.value),
          {
            "data-slot": (attrs["data-slot"] as string | undefined) ?? "progress-value",
            "aria-hidden": "true",
            class: progress().value({
              className: (attrClass ?? props.class) as string | undefined,
            }),
          },
          rest,
        ),
        hasContent(slotContent) ? slotContent : displayValue,
      );
    };
  },
});
