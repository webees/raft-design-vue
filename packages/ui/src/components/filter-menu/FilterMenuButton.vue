<script setup lang="ts">
import { omitAttrs } from "../../lib/attrs";
import { Popover } from "../popover/Popover";
import PopoverContent from "../popover/PopoverContent.vue";
import type { FilterMenuButtonProps } from "./filter-menu";
import { useFilterMenu } from "./filter-menu-context";
import { filterMenu } from "./filter-menu.recipe";
import FilterFieldsPane from "./FilterFieldsPane.vue";
import FilterMenuButtonTrigger from "./FilterMenuButtonTrigger.vue";
import FilterValuePane from "./FilterValuePane.vue";

defineOptions({ name: "RaftFilterMenuButton", inheritAttrs: false });

const props = withDefaults(defineProps<FilterMenuButtonProps>(), {
  open: undefined,
  labelOrder: undefined,
});
const context = useFilterMenu("FilterMenuButton");
const attrs = useAttrs();
const ownOpen = ref(false);
const open = computed(() => props.open ?? ownOpen.value);
const phone = computed(() => context.phone());
const only = computed(() => (context.fields.length === 1 ? context.fields[0] : undefined));
const applied = computed(() => context.applied());
const accessibleName = computed(() =>
  applied.value.length > 0 ? context.messages.buttonApplied(applied.value.length) : undefined,
);
const triggerAttrs = computed(() => omitAttrs(attrs, "class"));
const styles = filterMenu();
const fieldsRef = ref<{ focus: () => void } | null>(null);
const valueRef = ref<{ focus: () => void } | null>(null);
const paneClass = computed(() => (only.value ? styles.valuesPopup() : styles.popup()));

const setOpen = (next: boolean) => {
  if (props.open === undefined) ownOpen.value = next;
  props.onOpenChange?.(next);
};
const setTrigger = (target: unknown) => {
  context.buttonRef.value = (target as { el?: HTMLElement | null } | null)?.el ?? null;
};
const initialFocus = () => {
  const pane = only.value ? valueRef.value : fieldsRef.value;
  pane?.focus();
  return false;
};
const openOnPhone = () =>
  context.openSheet(only.value?.key ?? null, false, context.buttonRef.value);
const finalFocus = () => context.buttonRef.value ?? true;

watch(
  open,
  (next) => {
    if (!next) return;
    nextTick(() => (only.value ? valueRef.value : fieldsRef.value)?.focus());
  },
  { flush: "post", immediate: true },
);
</script>

<template>
  <FilterMenuButtonTrigger
    v-if="phone"
    :ref="setTrigger"
    :label="context.messages.button"
    :aria-label="accessibleName"
    :label-order="props.labelOrder"
    v-bind="triggerAttrs"
    :class="props.class"
    :aria-expanded="false"
    aria-haspopup="dialog"
    :activate="openOnPhone"
  />
  <Popover v-else :open="open" @update:open="setOpen">
    <FilterMenuButtonTrigger
      :ref="setTrigger"
      :label="context.messages.button"
      :aria-label="accessibleName"
      :label-order="props.labelOrder"
      v-bind="triggerAttrs"
      :class="props.class"
      :aria-expanded="open"
      aria-haspopup="dialog"
      :activate="() => setOpen(!open)"
    />
    <PopoverContent
      :anchor="context.buttonRef.value"
      align="start"
      :avoid-collisions="true"
      :arrow="false"
      :initial-focus="initialFocus"
      :final-focus="finalFocus"
      :class="paneClass"
      data-slot="filter-menu-popup"
    >
      <FilterValuePane
        v-if="only"
        ref="valueRef"
        :field="only"
      />
      <FilterFieldsPane v-else ref="fieldsRef" :on-close="() => setOpen(false)" />
    </PopoverContent>
  </Popover>
</template>
