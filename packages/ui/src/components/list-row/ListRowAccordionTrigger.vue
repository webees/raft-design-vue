<script setup lang="ts">
import { ChevronDown } from "lucide-vue-next";
import { AccordionHeader, AccordionTrigger, injectAccordionItemContext } from "reka-ui";
import { listRow } from "./list-row.variants";
import ListRow from "./ListRow.vue";
import ListRowChevron from "./ListRowChevron.vue";

defineOptions({ name: "RaftListRowAccordionTrigger", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    headingLevel?: 2 | 3 | 4 | 5 | 6;
    disabled?: boolean;
    as?: string;
    class?: string;
  }>(),
  { headingLevel: 4 },
);

const attrs = useAttrs();
const context = injectAccordionItemContext();
const styles = listRow();
const headingTag = computed(() => `h${props.headingLevel}`);
const open = computed(() => context?.open.value ?? false);
const triggerAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <AccordionHeader
    data-slot="list-row-accordion-header"
    :as="headingTag"
    :class="styles.accordionHeader()"
  >
    <AccordionTrigger
      v-bind="triggerAttrs"
      as-child
      :disabled="disabled"
      :data-panel-open="open ? '' : undefined"
    >
      <ListRow variant="plain" :as="as" :class="props.class">
        <slot />
        <ListRowChevron :class="styles.accordionChevron()">
          <ChevronDown aria-hidden="true" />
        </ListRowChevron>
      </ListRow>
    </AccordionTrigger>
  </AccordionHeader>
</template>
