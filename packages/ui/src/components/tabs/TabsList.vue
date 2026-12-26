<script setup lang="ts">
import { TabsList, injectTabsRootContext } from "reka-ui";
import { tabs, type TabsVariant } from "./tabs.variants";
import { tabsUiContextKey, useTabsUi } from "./tabs-context";
import { useTabsRowOverflow } from "./use-tabs-row-overflow";

defineOptions({ name: "RaftTabsList", inheritAttrs: false });

const props = defineProps<{
  ariaLabel?: string;
  as?: string;
  asChild?: boolean;
  variant?: TabsVariant;
}>();

const attrs = useAttrs();
const parentUi = useTabsUi();
const ui = {
  get placement() {
    return parentUi.placement;
  },
  get variant() {
    return props.variant ?? parentUi.variant;
  },
};
provide(tabsUiContextKey, ui);
const root = injectTabsRootContext();
const attach = useTabsRowOverflow(
  ref(null),
  root.modelValue,
  () => ui.placement === "top" || ui.placement === "bottom",
);

const listClass = computed(() =>
  tabs({ variant: ui.variant, placement: ui.placement }).list({
    className: attrs.class as string,
  }),
);
</script>

<template>
  <TabsList
    :ref="attach"
    :aria-label="ariaLabel"
    :as="as"
    :as-child="asChild"
    data-slot="tabs-list"
    :data-variant="ui.variant"
    :data-placement="ui.placement"
    :class="listClass"
    v-bind="{ ...attrs, class: undefined }"
  >
    <slot />
  </TabsList>
</template>
