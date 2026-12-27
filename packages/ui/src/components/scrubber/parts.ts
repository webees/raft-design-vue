import { Primitive, SliderRange } from "reka-ui";
import { defineComponent, h, type PropType } from "vue";

import { callHandlers } from "../../lib/call-handlers";
import { scrubberPosition, useScrubberContext } from "./scrubber-context";
import { scrubber } from "./scrubber.recipe";

function bindPart(
  attrs: Record<string, unknown>,
  props: { as: string; asChild: boolean },
  dataSlot: string,
  classes: (className: string | undefined) => string,
  style: Record<string, string>,
) {
  const { class: attrClass, style: ownStyle, ...rest } = attrs;
  return {
    ...rest,
    as: props.as,
    asChild: props.asChild,
    "data-slot": (attrs["data-slot"] as string | undefined) ?? dataSlot,
    class: classes(attrClass as string | undefined),
    style: [ownStyle, style],
  };
}

export const ScrubberMarkers = defineComponent({
  name: "RaftScrubberMarkers",
  inheritAttrs: false,
  props: {
    as: { type: String, default: "div" },
    asChild: { type: Boolean, default: false },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const { class: attrClass, ...rest } = attrs;
      return h(
        Primitive,
        {
          ...rest,
          as: props.as,
          asChild: props.asChild,
          "data-slot": (attrs["data-slot"] as string | undefined) ?? "scrubber-markers",
          class: scrubber().markers({ className: attrClass as string | undefined }),
          onPointerdown: (event: PointerEvent) => {
            event.stopPropagation();
            callHandlers(rest.onPointerdown, event);
          },
        },
        slots.default ? { default: slots.default } : undefined,
      );
    };
  },
});

export const ScrubberBuffered = defineComponent({
  name: "RaftScrubberBuffered",
  inheritAttrs: false,
  props: {
    value: { type: Number, required: true },
    as: { type: String, default: "div" },
    asChild: { type: Boolean, default: false },
  },
  setup(props, { attrs }) {
    const context = useScrubberContext("ScrubberBuffered");
    return () =>
      h(Primitive, {
        ...bindPart(
          attrs,
          props,
          "scrubber-buffered",
          (className) => scrubber().buffered({ className }),
          { width: scrubberPosition(props.value, context.max.value) },
        ),
        "aria-hidden": attrs["aria-hidden"] ?? "true",
      });
  },
});

export const ScrubberIndicator = defineComponent({
  name: "RaftScrubberIndicator",
  inheritAttrs: false,
  props: {
    as: { type: String, default: "span" },
    asChild: { type: Boolean, default: false },
  },
  setup(props, { attrs }) {
    return () =>
      h(
        SliderRange,
        bindPart(
          attrs,
          props,
          "scrubber-indicator",
          (className) => scrubber().indicator({ className }),
          { top: "0px", bottom: "0px" },
        ),
      );
  },
});

type MarkerSlot = "marker" | "draftMarker";

function createMarker(name: string, dataSlot: string, slot: MarkerSlot) {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: {
      value: { type: Number as PropType<number>, required: true },
      as: { type: String, default: "button" },
      asChild: { type: Boolean, default: false },
    },
    setup(props, { attrs, slots }) {
      const context = useScrubberContext(name);
      return () => {
        return h(
          Primitive,
          {
            ...bindPart(attrs, props, dataSlot, (className) => scrubber()[slot]({ className }), {
              left: scrubberPosition(props.value, context.max.value),
            }),
            type: attrs.type ?? (props.as === "button" ? "button" : void 0),
          },
          slots.default ? { default: slots.default } : undefined,
        );
      };
    },
  });
}

export const ScrubberMarker = createMarker("RaftScrubberMarker", "scrubber-marker", "marker");
export const ScrubberDraftMarker = createMarker(
  "RaftScrubberDraftMarker",
  "scrubber-draft-marker",
  "draftMarker",
);
