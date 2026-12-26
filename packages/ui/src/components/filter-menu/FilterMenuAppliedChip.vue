<script setup lang="ts">
import { FilterChip } from "../filter-chip/parts";
import FilterChipRemove from "../filter-chip/FilterChipRemove.vue";
import FilterChipTrigger from "../filter-chip/FilterChipTrigger.vue";
import { isHTMLElement } from "../../lib/owner-window";
import { Popover } from "../popover/Popover";
import PopoverContent from "../popover/PopoverContent.vue";
import PopoverTrigger from "../popover/PopoverTrigger.vue";
import { filterChosenLabels, type FilterField } from "./filter-menu";
import { useFilterMenu } from "./filter-menu-context";
import { filterMenu } from "./filter-menu.recipe";
import FilterValuePane from "./FilterValuePane.vue";

defineOptions({ name: "RaftFilterMenuAppliedChip" });

const props = defineProps<{
  field: FilterField;
  registerTrigger?: (element: HTMLElement | null) => void;
  onRemoved?: () => void;
  onOpenChange?: (open: boolean, emptied: boolean) => void;
}>();

const context = useFilterMenu("FilterMenuChips");
const styles = filterMenu();
const open = ref(false);
const triggerEl = ref<HTMLElement | null>(null);
const valueRef = ref<{ focus: () => void } | null>(null);
const phone = computed(() => context.phone());
const labels = computed(() => filterChosenLabels(context.getValue(), props.field));
const text = computed(() =>
  labels.value.length > 0
    ? context.messages.chip(props.field.label, labels.value)
    : props.field.label,
);
const triggerElement = (target: unknown): HTMLElement | null => {
  if (isHTMLElement(target)) return target;
  if (!target || typeof target !== "object") return null;
  const candidate = target as { $el?: unknown };
  return isHTMLElement(candidate.$el) ? candidate.$el : null;
};
const setTrigger = (target: unknown) => {
  triggerEl.value = triggerElement(target);
  props.registerTrigger?.(triggerEl.value);
};
const changeOpen = (next: boolean) => {
  if (phone.value) {
    open.value = false;
    return;
  }
  open.value = next;
  props.onOpenChange?.(next, labels.value.length === 0);
};
const onTriggerClick = (event: MouseEvent) => {
  if (!phone.value) return;
  const target = isHTMLElement(event.currentTarget) ? event.currentTarget : triggerEl.value;
  context.openSheet(props.field.key, true, target);
};
const remove = () => {
  props.onRemoved?.();
  context.clear(props.field);
};

watch(
  open,
  (next) => {
    if (next) nextTick(() => valueRef.value?.focus());
  },
  { flush: "post" },
);
</script>

<template>
  <Popover :open="open && !phone" @update:open="changeOpen">
    <FilterChip
      data-slot="filter-menu-chip"
      :data-field="props.field.key"
      :title="text"
    >
      <PopoverTrigger as-child>
        <FilterChipTrigger
          :ref="setTrigger"
          data-slot="filter-chip-trigger"
          @click="onTriggerClick"
        >
          <span v-if="props.field.icon" aria-hidden="true" :class="styles.chipIcon()">
            <component :is="() => props.field.icon" />
          </span>
          <span>{{ text }}</span>
        </FilterChipTrigger>
      </PopoverTrigger>
      <FilterChipRemove
        :label="context.messages.removeChip(props.field.label)"
        @click="remove"
      />
    </FilterChip>
    <PopoverContent
      :anchor="triggerEl"
      align="start"
      :avoid-collisions="true"
      :arrow="false"
      :initial-focus="
        () => {
          valueRef?.focus();
          return false;
        }
      "
      :class="styles.valuesPopup()"
      data-slot="filter-menu-chip-popup"
    >
      <FilterValuePane ref="valueRef" :field="props.field" />
    </PopoverContent>
  </Popover>
</template>
