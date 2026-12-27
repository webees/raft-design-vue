<script setup lang="ts">
import { omitAttrs } from "../../lib/attrs";
import SortArrow from "./SortArrow.vue";
import type { TableSortDirection, TableSortProps } from "./sort-props";
import { table } from "./table.variants";

defineOptions({ name: "RaftTableSortButton", inheritAttrs: false });

const props = withDefaults(defineProps<TableSortProps & { head?: boolean }>(), {
  sort: undefined,
  firstSort: "ascending",
  align: "left",
  head: false,
});

const emit = defineEmits<{ sortChange: [sort: TableSortDirection] }>();
const attrs = useAttrs();
const rootAttrs = computed(() => omitAttrs(attrs, "class", "type", "data-slot"));

const sorted = computed(() => props.sort !== undefined);
const buttonClass = computed(() => {
  const styles = table({ align: props.align, sorted: sorted.value });
  return (props.head ? styles.headSortButton : styles.sortButton)({
    className: attrs.class as string,
  });
});
const arrowClass = table().sortArrow();
const buttonType = computed<"button" | "reset" | "submit">(
  () => (attrs.type as "button" | "reset" | "submit" | undefined) ?? "button",
);
const nextSort = computed<TableSortDirection>(() => {
  if (!props.sort) return props.firstSort;
  return props.sort === "ascending" ? "descending" : "ascending";
});

function onClick() {
  emit("sortChange", nextSort.value);
}
</script>

<template>
  <button
    v-bind="rootAttrs"
    :type="buttonType"
    :class="buttonClass"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'table-sort-button'"
    @click="onClick"
  >
    <SortArrow v-if="align === 'right'" :sort="sort" :class="arrowClass" />
    <slot />
    <SortArrow v-if="align === 'left'" :sort="sort" :class="arrowClass" />
  </button>
</template>
