<script setup lang="ts">
import { SwitchRoot } from "reka-ui";

import { switchRecipe } from "./switch.recipe";
import { SwitchThumb } from "./parts";

defineOptions({ name: "RaftSwitch", inheritAttrs: false });

const {
  modelValue = false,
  disabled = false,
  name,
} = defineProps<{
  modelValue?: boolean;
  disabled?: boolean;
  name?: string;
}>();
const emit = defineEmits<{ "update:modelValue": [value: boolean] }>();
const attrs = useAttrs();
const { root } = switchRecipe();
const rootClass = computed(() => root({ className: attrs.class as string }));
</script>

<template>
  <SwitchRoot
    v-bind="{ ...attrs, class: undefined }"
    :model-value="modelValue"
    :disabled="disabled"
    :name="name"
    data-slot="switch"
    :data-checked="modelValue ? '' : undefined"
    :data-unchecked="modelValue ? undefined : ''"
    :class="rootClass"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <slot>
      <SwitchThumb />
    </slot>
  </SwitchRoot>
</template>
