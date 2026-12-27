<script setup lang="ts">
import { usePhoneMedia } from "../../lib/phone-media";
import { usePortalWindowRef } from "../../lib/portal-container";
import {
  filterChosenOf,
  type FilterField,
  type FilterMenuProps,
  type FilterMenuValue,
} from "./filter-menu";
import {
  provideFilterMenu,
  type FilterMenuContext,
  type FilterMenuSheetState,
} from "./filter-menu-context";
import FilterSheet from "./FilterSheet.vue";

defineOptions({ name: "RaftFilterMenu", inheritAttrs: false });

const props = defineProps<FilterMenuProps>();
const phone = usePhoneMedia(usePortalWindowRef());
const buttonRef = ref<HTMLElement | null>(null);
const sheet = reactive<FilterMenuSheetState>({
  open: false,
  field: null,
  fromChip: false,
  returnTo: null,
});
const latest = ref<FilterMenuValue>(props.value);

watch(
  () => props.value,
  (value) => {
    latest.value = value;
  },
  { flush: "sync" },
);

const change = (next: FilterMenuValue) => {
  latest.value = next;
  props.onValueChange?.(next);
};
const toggle = (field: FilterField, option: string) => {
  const current = filterChosenOf(latest.value, field);
  const next = current.includes(option)
    ? current.filter((each) => each !== option)
    : field.single
      ? [option]
      : [...current, option];
  change({ ...latest.value, [field.key]: next });
};
const clear = (field: FilterField) => change({ ...latest.value, [field.key]: [] });
const clearAll = () => change({});
const openSheet = (field: string | null, fromChip: boolean, returnTo: HTMLElement | null) => {
  sheet.returnTo = returnTo;
  sheet.field = field;
  sheet.fromChip = fromChip;
  sheet.open = true;
};
const applied = computed(() =>
  props.fields.filter((field) => filterChosenOf(props.value, field).length > 0),
);

const context: FilterMenuContext = {
  get fields() {
    return props.fields;
  },
  getValue: () => props.value,
  applied: () => applied.value,
  get messages() {
    return props.messages;
  },
  toggle,
  clear,
  clearAll,
  phone: () => phone.value,
  buttonRef,
  sheet,
  openSheet,
};
provideFilterMenu(context);
</script>

<template>
  <slot />
  <FilterSheet v-if="phone" />
</template>
