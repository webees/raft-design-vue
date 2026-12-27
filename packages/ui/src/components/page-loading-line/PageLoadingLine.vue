<script setup lang="ts">
import { primitivePartAttrs } from "../../lib/primitive-part";
import {
  PAGE_LOADING_LINE_FINISH_MS,
  PAGE_LOADING_LINE_MAX_WHILE_LOADING,
  PAGE_LOADING_LINE_SHOW_AFTER_MS,
  PAGE_LOADING_LINE_START,
  pageLoadingLine,
} from "./page-loading-line.recipe";

defineOptions({ name: "RaftPageLoadingLine", inheritAttrs: false });

type Phase = "hidden" | "waiting" | "shown" | "finishing" | "fading";

const props = withDefaults(
  defineProps<{ loading: boolean; value?: number | null; failed?: boolean }>(),
  { failed: false },
);
const attrs = useAttrs();
const rootClass = computed(() => pageLoadingLine().root({ className: attrs.class as string }));

const phase = ref<Phase>("hidden");
const width = ref(0);
let prevLoading = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const rootAttrs = computed(() =>
  primitivePartAttrs(attrs, "page-loading-line", {
    "data-fading": phase.value === "fading" ? "" : undefined,
    role: "progressbar",
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuenow": props.value != null ? Math.round(width.value) : undefined,
  }),
);

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

const sync = () => {
  let current = phase.value;
  let currentWidth = width.value;
  if (props.loading !== prevLoading) {
    prevLoading = props.loading;
    if (props.loading) {
      current = "waiting";
      currentWidth = 0;
    } else if (current === "shown" && !props.failed && !prefersReducedMotion()) {
      current = "finishing";
      currentWidth = 100;
    } else {
      current = "hidden";
    }
  }
  if (props.loading) {
    const target = Math.min(
      PAGE_LOADING_LINE_MAX_WHILE_LOADING,
      Math.max(PAGE_LOADING_LINE_START, props.value ?? PAGE_LOADING_LINE_START),
    );
    currentWidth = Math.max(currentWidth, target);
  }
  phase.value = current;
  width.value = currentWidth;
};

watch(() => [props.loading, props.failed, props.value], sync, { immediate: true });

watch(
  phase,
  (current) => {
    clearTimeout(timer);
    const next: Partial<Record<Phase, [Phase, number]>> = {
      waiting: ["shown", PAGE_LOADING_LINE_SHOW_AFTER_MS],
      finishing: ["fading", PAGE_LOADING_LINE_FINISH_MS],
      fading: ["hidden", PAGE_LOADING_LINE_FINISH_MS],
    };
    const step = next[current];
    if (step) timer = setTimeout(() => (phase.value = step[0]), step[1]);
  },
  { immediate: true },
);

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div
    v-if="phase === 'shown' || phase === 'finishing' || phase === 'fading'"
    v-bind="rootAttrs"
    :class="rootClass"
  >
    <span
      data-slot="page-loading-line-fill"
      :class="pageLoadingLine().fill()"
      :style="{ width: `${width}%` }"
    />
  </div>
</template>
