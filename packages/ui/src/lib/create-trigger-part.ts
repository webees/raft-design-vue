import { defineComponent, h, type Component } from "vue";

interface TriggerPartOptions {
  name: string;
  component: Component;
  dataSlot: string;
  classes: (className?: string) => string;
}

/** Reka trigger whose class comes from the owning recipe and forwards caller attrs. */
export function createTriggerPart({ name, component, dataSlot, classes }: TriggerPartOptions) {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: { asChild: { type: Boolean, default: false } },
    setup:
      (props, { attrs, slots }) =>
      () => {
        const { class: attrClass, ...rest } = attrs;
        return h(
          component,
          {
            ...rest,
            asChild: props.asChild,
            "data-slot": (rest["data-slot"] as string | undefined) ?? dataSlot,
            class: classes(attrClass as string | undefined),
          },
          { default: () => slots.default?.() },
        );
      },
  });
}
