<script setup lang="ts">
import { TabsTrigger, injectTabsRootContext } from "reka-ui";
import type { ItemProps } from "../../lib/item-props";
import { useItemBindings } from "../../lib/item-bindings";
import { toElement } from "../../lib/dom";
import { tabs } from "./tabs.variants";
import { useTabsUi } from "./tabs-context";
import DropPlaceholder from "../drag/DropPlaceholder.vue";

defineOptions({ name: "RaftTabsTab", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    ItemProps & {
      /** Draw the dashed place instead of the content, while the tab is lifted. */
      dropPlace?: boolean;
    }
  >(),
  { disabled: false, asChild: false, dropPlace: false },
);

const ui = useTabsUi();
const root = injectTabsRootContext();
const active = computed(() => root.modelValue.value === props.value);
const { tapRef, rootAttrs } = useItemBindings(props, (className) =>
  tabs({ variant: ui.variant, placement: ui.placement }).tab({ className }),
);
const attrs = useAttrs();
const triggerEl = ref<HTMLElement | null>(null);

/**
 * Reka hardcodes the trigger's own id and aria links; an explicit id or
 * aria-controls/aria-describedby from the caller has to win (Tab forwards them
 * to this button, not its wrapper).
 */
const setRef = (node: unknown) => {
  tapRef(node);
  triggerEl.value = toElement(node);
};
const syncExplicitAttrs = () => {
  const el = triggerEl.value;
  if (!el) return;
  const explicitId = attrs.id;
  el.setAttribute(
    "id",
    explicitId != null && explicitId !== false
      ? String(explicitId)
      : `${root.baseId}-trigger-${props.value}`,
  );
  const controls = attrs["aria-controls"];
  if (controls != null && controls !== false) {
    el.setAttribute("aria-controls", String(controls));
  } else if (root.contentIds.value.has(props.value)) {
    el.setAttribute("aria-controls", `${root.baseId}-content-${props.value}`);
  } else {
    el.removeAttribute("aria-controls");
  }
  const describedBy = attrs["aria-describedby"];
  if (describedBy != null && describedBy !== false)
    el.setAttribute("aria-describedby", String(describedBy));
  else el.removeAttribute("aria-describedby");
};
onMounted(syncExplicitAttrs);
onUpdated(syncExplicitAttrs);
watch(() => root.contentIds.value, syncExplicitAttrs, { flush: "post" });

const contentClass = computed(() =>
  tabs({ variant: ui.variant, placement: ui.placement }).content({
    className: props.dropPlace ? "invisible" : undefined,
  }),
);
</script>

<template>
  <TabsTrigger
    :ref="setRef"
    data-slot="tabs-tab"
    :data-active="active ? '' : undefined"
    v-bind="rootAttrs"
  >
    <span data-slot="tabs-tab-content" :class="contentClass"><slot /></span>
    <DropPlaceholder v-if="dropPlace" class="absolute inset-0 z-raised rounded-control" />
  </TabsTrigger>
</template>
