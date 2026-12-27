<script setup lang="ts">
import { useInvalidAttributes } from "../../lib/form-invalid";
import { textarea } from "./textarea.variants";

defineOptions({ name: "RaftTextarea", inheritAttrs: false });
const props = withDefaults(defineProps<{ invalid?: boolean }>(), { invalid: false });
const attrs = useAttrs();
const { root } = textarea();
const rootClass = computed(() => root({ className: attrs.class as string }));
const { active: hasInvalidAttr, data: invalidData } = useInvalidAttributes(
  () => props.invalid,
  attrs,
);
</script>

<template>
  <textarea
    v-bind="{ ...attrs, class: undefined }"
    data-slot="textarea"
    :data-invalid="invalidData"
    :aria-invalid="hasInvalidAttr ? 'true' : undefined"
    :class="rootClass"
  />
</template>
