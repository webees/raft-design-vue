import { Primitive } from "reka-ui";
import {
  computed,
  defineComponent,
  h,
  inject,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  watch,
} from "vue";

import { omitAttrs } from "../../lib/attrs";
import { recipePartFactory } from "../../lib/slot-part";
import { meterContextKey } from "./meter-context";
import { meter } from "./meter.variants";

type MeterSlot = "indicator" | "label" | "value";

const simple = recipePartFactory(meter);

export const MeterHeader = simple("MeterHeader", "header");
export const MeterTrack = simple("MeterTrack", "track");

const part = (name: string, slot: MeterSlot, tag: string, dataSlot: string) =>
  defineComponent({
    name,
    inheritAttrs: false,
    props: {
      as: { type: String, default: undefined },
      asChild: { type: Boolean, default: false },
    },
    setup(props, { attrs, slots }) {
      const context = inject(meterContextKey, undefined);
      const classes = computed(() =>
        meter()[slot]({ className: attrs.class as string | undefined }),
      );
      const style = computed(() =>
        slot === "indicator"
          ? [
              {
                insetInlineStart: 0,
                height: "inherit",
                width: `${context?.value.percentage ?? 0}%`,
              },
              attrs.style,
            ]
          : attrs.style,
      );
      const generatedId = useId();
      const resolvedId = computed(() => (attrs.id as string | undefined) ?? generatedId);
      if (context && slot === "label") {
        let release: (() => void) | undefined;
        const syncLabelId = (id: string) => {
          release?.();
          release = context.value.registerLabelId(id);
        };
        onMounted(() => {
          syncLabelId(resolvedId.value);
        });
        watch(
          resolvedId,
          (id) => {
            syncLabelId(id);
          },
          { flush: "post" },
        );
        onBeforeUnmount(() => release?.());
      }
      const defaultAttrs = computed(() => ({
        id: slot === "label" ? resolvedId.value : undefined,
        role: slot === "label" ? "presentation" : undefined,
        "aria-hidden": slot === "value" ? "true" : undefined,
      }));
      return () =>
        h(
          Primitive,
          mergeProps(defaultAttrs.value, omitAttrs(attrs, "class", "style"), {
            as: (props.as ?? tag) as string,
            "as-child": props.asChild,
            "data-slot": (attrs["data-slot"] as string | undefined) ?? dataSlot,
            style: style.value,
            class: classes.value,
          }),
          {
            default: () => (slot === "value" ? context?.value.valueText : slots.default?.()),
          },
        );
    },
  });

export const MeterIndicator = part("RaftMeterIndicator", "indicator", "div", "meter-indicator");
export const MeterLabel = part("RaftMeterLabel", "label", "span", "meter-label");
export const MeterValue = part("RaftMeterValue", "value", "span", "meter-value");
