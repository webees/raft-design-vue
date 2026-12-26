<script setup lang="ts">
import { cn } from "../../lib/cn";
import { isProduction } from "../../lib/env";
import { BACK } from "./panel-stack";
import { usePanelStackPageSlot } from "./panel-stack-context";
import { panelStack } from "./panel-stack.recipe";

defineOptions({ name: "RaftPanelStackPage", inheritAttrs: false });

const props = withDefaults(defineProps<{ value?: string; className?: string }>(), {});
const attrs = useAttrs();
const slot = usePanelStackPageSlot();
const pageRef = ref<HTMLDivElement | null>(null);
const setPage = (el: unknown) => {
  pageRef.value = (el as HTMLDivElement | null) ?? null;
};
const depth = computed(() => slot?.value.depth ?? 0);
const isCurrent = computed(() => slot?.value.current ?? false);
const exiting = computed(() => slot?.value.exiting ?? false);
const below = computed(() => (slot ? !slot.value.current && !slot.value.exiting : false));
const enter = slot?.value.enter ?? false;

const warnMissingBack = () => {
  if (isProduction() || depth.value === 0 || !isCurrent.value) return;
  if (pageRef.value?.querySelector(BACK)) return;
  console.warn(
    "raft-ui: a pushed PanelStackPage has no PanelStackBack. Start its PanelHeader with PanelStackBack, then the page's own title (panel-stack.md, Anatomy).",
  );
};
onMounted(warnMissingBack);
watch([depth, isCurrent], warnMissingBack, { flush: "post" });

const classes = computed(() =>
  panelStack().page({ className: cn(props.className, attrs.class as string | undefined) }),
);
</script>

<template>
  <div
    :ref="setPage"
    v-bind="{ ...attrs, class: undefined }"
    data-slot="panel-stack-page"
    :data-key="slot?.entryKey"
    :data-depth="depth"
    :data-current="isCurrent ? '' : undefined"
    :data-below="below ? '' : undefined"
    :data-exiting="exiting ? '' : undefined"
    :data-enter="enter ? '' : undefined"
    :inert="below || exiting ? true : undefined"
    :class="classes"
  >
    <slot />
  </div>
</template>
