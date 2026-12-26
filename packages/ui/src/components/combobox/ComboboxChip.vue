<script setup lang="ts">
import { toElement } from "../../lib/dom";
import { cn } from "../../lib/cn";
import { combobox } from "./combobox.recipe";
import { useComboboxSelection } from "./combobox-context";
import { useOverflowTitle } from "../../lib/use-overflow-title";
defineOptions({ name: "RaftComboboxChip", inheritAttrs: false });
const props = withDefaults(
  defineProps<{ value?: string; className?: string; size?: "md" | "sm"; title?: string }>(),
  { size: "md" },
);
const attrs = useAttrs();
const { values } = useComboboxSelection();
const visible = computed(() => !props.value || values.value.includes(props.value));
const classes = computed(() => cn(combobox().chip(), props.className, attrs.class as string));
const chipEl = ref<HTMLElement | null>(null);
const setChip = (value: unknown) => {
  chipEl.value = toElement(value);
};
useOverflowTitle(chipEl, () => props.title);
</script>

<template>
  <span
    v-if="visible"
    :ref="setChip"
    v-bind="{ ...attrs, class: undefined }"
    :data-slot="(attrs['data-slot'] as string) ?? 'combobox-chip'"
    :data-value="value"
    :data-size="size"
    :title="title"
    :class="classes"
    ><slot
  /></span>
</template>
