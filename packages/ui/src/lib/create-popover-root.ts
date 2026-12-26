import { PopoverRoot } from "reka-ui";
import { defineComponent, h } from "vue";

import { useDisclosureRoot } from "./use-disclosure-state";

export function createPopoverRoot(name: string) {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: {
      defaultOpen: { type: Boolean, default: false },
      open: { type: Boolean, default: undefined },
      modal: { type: Boolean, default: false },
    },
    emits: ["update:open"],
    setup(props, { attrs, emit, slots }) {
      const { open, update } = useDisclosureRoot(props, (_event, value) =>
        emit("update:open", value),
      );
      return () =>
        h(
          PopoverRoot,
          {
            ...attrs,
            "default-open": props.defaultOpen,
            open: open.value,
            modal: props.modal,
            "onUpdate:open": update,
          },
          { default: () => slots.default?.() },
        );
    },
  });
}
