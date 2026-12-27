<script setup lang="ts">
import { Primitive } from "reka-ui";
import { cn } from "../../lib/cn";
import { toElement } from "../../lib/dom";
import type { PrimitivePartProps } from "../../lib/primitive-part";
import { useFitItem } from "../fit-toolbar/use-fit-item";
import { selectionToolbar } from "./selection-toolbar.recipe";

defineOptions({ name: "RaftSelectionToolbarHint", inheritAttrs: false });

const props = withDefaults(defineProps<PrimitivePartProps>(), { as: undefined, asChild: false });
const attrs = useAttrs();
const styles = selectionToolbar();
const item = useFitItem({ label: 10 });
const rootClass = computed(() =>
  styles.hint({
    className: cn(props.class, attrs.class as string | undefined),
  }),
);
const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...item.props.value, ...rest };
});

function setElement(value: unknown) {
  item.ref.value = toElement(value) as HTMLElement | null;
}
</script>

<template>
  <Primitive
    :ref="setElement"
    :as="props.as ?? 'span'"
    :as-child="props.asChild"
    v-bind="rootAttrs"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'selection-toolbar-hint'"
    :class="rootClass"
  >
    <slot />
  </Primitive>
</template>
