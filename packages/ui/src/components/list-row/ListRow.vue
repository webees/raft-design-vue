<script setup lang="ts">
import { Primitive } from "reka-ui";
import { callHandlers } from "../../lib/call-handlers";
import { cn } from "../../lib/cn";
import { useTouchPress } from "../../lib/touch-press";
import { listRow, type ListRowTone, type ListRowVariant } from "./list-row.variants";

defineOptions({ name: "RaftListRow", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    variant?: ListRowVariant;
    tone?: ListRowTone;
    action?: boolean;
    selected?: boolean;
    interactive?: boolean;
    cell?: boolean;
    attached?: boolean;
    pressed?: boolean;
    as?: string;
    asChild?: boolean;
    class?: string;
  }>(),
  {
    variant: "default",
    tone: "default",
    action: false,
    selected: false,
    interactive: true,
    cell: false,
    attached: false,
    pressed: false,
    asChild: false,
  },
);

const attrs = useAttrs();
const styles = listRow();
const touch = useTouchPress(() => props.interactive);
const rowClass = computed(() =>
  cn(
    styles.root({
      variant: props.variant,
      interactive: props.interactive,
      cell: props.cell,
      attached: props.attached,
    }),
    props.class,
  ),
);
const tag = computed(() => props.as ?? (props.interactive ? "button" : "div"));
const type = computed(
  () =>
    (attrs.type as string | undefined) ??
    (props.interactive && !props.asChild && !props.as ? "button" : undefined),
);
const pressing = computed(() => props.interactive && (props.pressed || touch.pressed.value));
const rootAttrs = computed(() => {
  const { class: _class, type: _type, onPointerdown, onPointerDown, ...rest } = attrs;
  const userHandlers = [onPointerdown, onPointerDown];
  const callUserHandlers = (event: Event) => {
    for (const handler of userHandlers) callHandlers(handler, event);
  };
  if (!props.interactive) {
    return {
      ...rest,
      ...(userHandlers.some(Boolean) ? { onPointerdown: callUserHandlers } : {}),
    };
  }
  return {
    ...rest,
    onPointerdown: (event: PointerEvent) => {
      touch.onPointerDown(event);
      callUserHandlers(event);
    },
  };
});
</script>

<template>
  <Primitive
    :as="tag"
    :as-child="asChild"
    v-bind="rootAttrs"
    :type="type"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'list-row'"
    :data-variant="variant"
    :data-action="action ? '' : undefined"
    :data-interactive="interactive ? '' : undefined"
    :data-tone="tone !== 'default' ? tone : undefined"
    :data-selected="selected ? '' : undefined"
    :data-attached="attached ? '' : undefined"
    :data-pressing="pressing ? '' : undefined"
    :class="rowClass"
  >
    <slot />
  </Primitive>
</template>
