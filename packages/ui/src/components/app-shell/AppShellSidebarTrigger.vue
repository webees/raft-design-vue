<script setup lang="ts">
import { cn } from "../../lib/cn";
import { Primitive } from "reka-ui";
import { PanelAction } from "../panel";
import { useOptionalAppShellSidebar } from "./app-shell-context";

defineOptions({ name: "RaftAppShellSidebarTrigger", inheritAttrs: false });
const attrs = useAttrs();

const props = withDefaults(
  defineProps<{
    as?: string;
    asChild?: boolean;
    class?: string;
  }>(),
  {
    as: undefined,
    asChild: false,
    class: undefined,
  },
);

const emit = defineEmits<{ click: [event: MouseEvent] }>();

const sidebar = useOptionalAppShellSidebar();

const label = computed(() => (sidebar?.open ? "Collapse sidebar" : "Expand sidebar"));
const rootClass = computed(() => cn("group/app-shell-sidebar-trigger max-md:hidden", props.class));
const triggerElement = computed(() =>
  props.asChild || (props.as !== undefined && props.as !== "button") ? Primitive : PanelAction,
);
const dataSlot = computed(() => {
  if (triggerElement.value === PanelAction) {
    return (attrs["data-slot"] as string | undefined) ?? "app-shell-sidebar-trigger";
  }
  return attrs["data-slot"] as string | undefined;
});

const handleClick = (event: MouseEvent) => {
  emit("click", event);
  if (!event.defaultPrevented) sidebar?.toggle();
};
</script>

<template>
  <template v-if="sidebar?.collapsible">
    <component
      :is="triggerElement"
      :as="as ?? 'button'"
      :as-child="asChild"
      :aria-label="label"
      :aria-controls="sidebar.sidebarId"
      :aria-expanded="sidebar.open"
      :data-state="sidebar.open ? 'expanded' : 'collapsed'"
      :data-slot="dataSlot"
      :title="label"
      :class="rootClass"
      v-bind="{ ...attrs, class: undefined }"
      @click="handleClick"
    >
      <slot />
    </component>
  </template>
</template>
