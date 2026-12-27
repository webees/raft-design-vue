<script setup lang="ts">
import { Primitive } from "reka-ui";
import { cn } from "../../lib/cn";
import { toElement } from "../../lib/dom";
import { useLabelValueFit } from "../../lib/label-value-fit";
import { primitivePartAttrs, type PrimitivePartProps } from "../../lib/primitive-part";
import { descriptionList, type DescriptionListDirection } from "./description-list.variants";

defineOptions({ name: "RaftDescriptionList", inheritAttrs: false });

const props = withDefaults(
  defineProps<PrimitivePartProps & { direction?: DescriptionListDirection }>(),
  {
    direction: "vertical",
  },
);

const attrs = useAttrs();
const list = ref<HTMLElement | null>(null);
const setList = (value: unknown) => {
  list.value = toElement(value);
};
const styles = computed(() => descriptionList({ direction: props.direction }));

useLabelValueFit(list, () => props.direction === "horizontal", {
  label: ":scope > [data-slot=description-item] > [data-slot=description-term]",
  value: ":scope > [data-slot=description-item] > [data-slot=description-details]",
});

const rootClass = computed(() => cn(styles.value.root(), "group/description-list", props.class));
const rootAttrs = computed(() =>
  primitivePartAttrs(attrs, "description-list", {
    "data-direction": props.direction,
  }),
);
</script>

<template>
  <Primitive
    :as="props.as ?? 'dl'"
    :as-child="props.asChild"
    :ref="setList"
    v-bind="rootAttrs"
    :class="rootClass"
  >
    <slot />
  </Primitive>
</template>
