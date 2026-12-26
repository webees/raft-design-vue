import { Primitive } from "reka-ui";
import { defineComponent, h, type Component, type PropType } from "vue";

import { formatTimecode, timecodeDateTime } from "./format-timecode";
import { useTimecodePrecision } from "./timecode-context";
import { timecode } from "./timecode.recipe";

export { default as Timecode } from "./Timecode.vue";

function createTimecodeValue(name: string, dataSlot: string, slot: "current" | "duration") {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: {
      value: { type: Number, required: true },
      as: { type: [String, Object, Function] as PropType<string | Component>, default: "time" },
      asChild: { type: Boolean, default: false },
    },
    setup(props, { attrs }) {
      const precision = useTimecodePrecision();
      return () => {
        const { class: attrClass, ...rest } = attrs;
        const styles = timecode();
        const text = formatTimecode(props.value, { precision: precision.precision() });
        const children =
          slot === "duration"
            ? [h("span", { "aria-hidden": "true", class: styles.separator() }, " / "), text]
            : text;
        return h(
          Primitive,
          {
            ...rest,
            as: props.as,
            asChild: props.asChild,
            "data-slot": (rest["data-slot"] as string | undefined) ?? dataSlot,
            dateTime: timecodeDateTime(props.value),
            class: styles[slot]({ className: attrClass as string | undefined }),
          },
          { default: () => children },
        );
      };
    },
  });
}

export const TimecodeCurrent = createTimecodeValue(
  "RaftTimecodeCurrent",
  "timecode-current",
  "current",
);

export const TimecodeDuration = createTimecodeValue(
  "RaftTimecodeDuration",
  "timecode-duration",
  "duration",
);
