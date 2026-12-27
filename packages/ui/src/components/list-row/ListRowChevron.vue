<script setup lang="ts">
import { ChevronRight } from "lucide-vue-next";
import { omitAttrs } from "../../lib/attrs";
import { cn } from "../../lib/cn";
import { listRow } from "./list-row.variants";

defineOptions({ name: "RaftListRowChevron", inheritAttrs: false });
const props = defineProps<{ class?: string }>();
const attrs = useAttrs();
const styles = listRow();
const chevronClass = computed(() => cn(styles.chevron(), props.class));
const rootAttrs = computed(() => omitAttrs(attrs, "class", "aria-hidden", "data-slot"));
const ariaHidden = computed<boolean | "true" | "false">(() => {
  const value = attrs["aria-hidden"];
  if (typeof value === "boolean") return value;
  return value === "false" ? "false" : "true";
});
</script>

<template>
  <span
    v-bind="rootAttrs"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'list-row-chevron'"
    :aria-hidden="ariaHidden"
    :class="chevronClass"
  >
    <slot><ChevronRight aria-hidden="true" /></slot>
  </span>
</template>
