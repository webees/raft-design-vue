<script setup lang="ts">
import {
  normalizeStyle,
  nextTick,
  type ComponentPublicInstance,
  type StyleValue,
  type VNodeChild,
} from "vue";

import { measureContent, observeTruncation, readNow, type Truncation } from "../../lib/truncation";
import { omitAttrs } from "../../lib/attrs";
import { ownerWindow } from "../../lib/owner-window";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip";
import { ellipsis } from "./ellipsis.variants";
import { provideEllipsis } from "./ellipsis-context";

defineOptions({ name: "RaftEllipsis", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    lines?: number;
    tooltip?: boolean | Exclude<VNodeChild, boolean | null | undefined>;
    expanded?: boolean;
    defaultExpanded?: boolean;
    expandOnClick?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
  }>(),
  {
    lines: 1,
    tooltip: true,
    expanded: undefined,
    defaultExpanded: false,
    expandOnClick: false,
    onExpandedChange: undefined,
  },
);

const emit = defineEmits<{
  "update:expanded": [value: boolean];
}>();

const attrs = useAttrs();
const slots = useSlots();
const INTERACTIVE =
  "a[href], button, input, select, textarea, summary, [tabindex], " +
  "[contenteditable]:not([contenteditable='false']), [role='button'], [role='link']";
const TOUCH_MEDIA_QUERY = "(hover: none), (pointer: coarse)";
const rootRef = ref<HTMLElement | null>(null);
const textRef = ref<HTMLElement | null>(null);
const contentRef = ref<HTMLElement | null>(null);
const afterRef = ref<HTMLElement | null>(null);
const textId = useId();
const expandedState = ref(props.defaultExpanded);
const expanded = computed(() => props.expanded ?? expandedState.value);
const truncation = ref<Truncation>(undefined);
const interactive = ref(false);
const open = ref(false);
const suppressTooltip = ref(false);
const multiline = computed(() => props.lines > 1);
const hasAfter = computed(() => Boolean(slots.after));
const hasTooltip = computed(() => props.tooltip !== false && props.tooltip != null);

const clickable = computed(
  () =>
    props.expandOnClick &&
    !hasAfter.value &&
    !interactive.value &&
    (truncation.value === true || expanded.value),
);
const truncated = computed(() => truncation.value === true && !expanded.value);
const afterHidden = computed(() => !truncated.value && !expanded.value);
const rootClass = computed(() =>
  ellipsis({
    multiline: multiline.value,
    expanded: expanded.value,
    clickable: clickable.value,
  }).root({ class: attrs.class as string | undefined }),
);
const textClass = computed(() =>
  ellipsis({
    multiline: multiline.value,
    expanded: expanded.value,
    clickable: clickable.value,
  }).text({ class: hasTooltip.value ? "select-auto" : undefined }),
);
const contentClass = ellipsis().content();
const spacerClass = ellipsis().spacer();
const afterClass = ellipsis().after();
const rootStyle = computed<StyleValue>(() => {
  if (props.lines <= 1) return attrs.style as StyleValue;
  return normalizeStyle([attrs.style, { "--ellipsis-lines": String(props.lines) }]);
});

function toggle() {
  const next = !expanded.value;
  if (props.expanded === undefined) expandedState.value = next;
  emit("update:expanded", next);
  props.onExpandedChange?.(next);
}

function closeTooltip() {
  open.value = false;
}

function suppressAfterTooltip() {
  suppressTooltip.value = true;
  closeTooltip();
}

function releaseAfterTooltip() {
  suppressTooltip.value = false;
}

function isTouchScreen() {
  const view = ownerWindow(textRef.value);
  return typeof view.matchMedia === "function" && view.matchMedia(TOUCH_MEDIA_QUERY).matches;
}

function measureNow() {
  const text = textRef.value;
  const content = contentRef.value;
  if (!text || !content) return undefined;
  const next = readNow({
    observe: () => [text, afterRef.value],
    watch: () => content,
    isolate: () => {
      rootRef.value?.setAttribute("data-measuring", "");
      return () => rootRef.value?.removeAttribute("data-measuring");
    },
    read: () => measureContent(text, content),
    commit: () => undefined,
  });
  commit(next);
  return next;
}

function commit(next: Truncation) {
  interactive.value = contentRef.value?.querySelector(INTERACTIVE) != null;
  if (expanded.value) return;
  truncation.value = next;
  if (next !== true) open.value = false;
}

let cleanup: (() => void) | undefined;

watch(
  [textRef, contentRef, rootRef, expanded, () => props.lines, hasAfter, hasTooltip],
  () => {
    cleanup?.();
    cleanup = undefined;
    const text = textRef.value;
    const content = contentRef.value;
    const root = rootRef.value;
    if (!text || !content || !root) return;
    const target = {
      observe: () => [text, afterRef.value],
      watch: () => content,
      isolate: () => {
        root.setAttribute("data-measuring", "");
        return () => root.removeAttribute("data-measuring");
      },
      read: () => measureContent(text, content),
      commit,
    };
    cleanup = observeTruncation(target);
  },
  { immediate: true, flush: "post" },
);

onBeforeUnmount(() => cleanup?.());

function handleOpenChange(next: boolean) {
  if (!next) {
    open.value = false;
    return;
  }
  if (expanded.value || suppressTooltip.value || isTouchScreen()) return;
  if (measureNow() === true) open.value = true;
}

function onClick(event: MouseEvent) {
  if (!clickable.value) return;
  const selection = ownerWindow(textRef.value).getSelection();
  if (
    selection &&
    !selection.isCollapsed &&
    selection.anchorNode != null &&
    textRef.value?.contains(selection.anchorNode)
  ) {
    return;
  }
  event.preventDefault();
  toggle();
}

function onKeyDown(event: KeyboardEvent) {
  if (!clickable.value || event.target !== event.currentTarget) return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    toggle();
  }
}

provideEllipsis({
  get expanded() {
    return expanded.value;
  },
  toggle,
  textId,
});

const forwardedAttrs = computed(() => omitAttrs(attrs, "class", "style"));

const renderText = () => {
  const after = slots.after?.({
    truncated: truncated.value,
    expanded: expanded.value,
    toggle,
  });
  return h(
    "span",
    {
      id: textId,
      ref: (element: Element | ComponentPublicInstance | null) => {
        textRef.value = element as HTMLElement | null;
      },
      "data-slot": "ellipsis-text",
      "data-truncated": truncated.value ? "" : undefined,
      class: textClass.value,
      role: clickable.value ? "button" : undefined,
      tabindex: clickable.value ? 0 : undefined,
      "aria-expanded": clickable.value ? expanded.value : undefined,
      onClick,
      onKeydown: onKeyDown,
    },
    [
      multiline.value && hasAfter.value
        ? h("span", {
            "aria-hidden": "true",
            "data-slot": "ellipsis-spacer",
            "data-hidden": afterHidden.value ? "" : undefined,
            class: spacerClass,
          })
        : null,
      multiline.value && hasAfter.value
        ? h(
            "span",
            {
              ref: (element: Element | ComponentPublicInstance | null) => {
                afterRef.value = element as HTMLElement | null;
              },
              "data-slot": "ellipsis-after",
              "data-hidden": afterHidden.value ? "" : undefined,
              inert: afterHidden.value || undefined,
              class: afterClass,
              onPointerenter: suppressAfterTooltip,
              onPointerleave: releaseAfterTooltip,
            },
            after,
          )
        : null,
      h(
        "span",
        {
          ref: (element: Element | ComponentPublicInstance | null) => {
            contentRef.value = element as HTMLElement | null;
          },
          "data-slot": "ellipsis-content",
          class: contentClass,
        },
        slots.default?.(),
      ),
    ],
  );
};

const renderTooltip = () =>
  h(
    Tooltip,
    { open: open.value && truncated.value, "onUpdate:open": handleOpenChange },
    {
      default: () => [
        h(TooltipTrigger, { asChild: true, openOnLongPress: false }, { default: renderText }),
        h(TooltipContent, null, {
          default: () => (props.tooltip === true ? slots.default?.() : props.tooltip),
        }),
      ],
    },
  );

watch(
  open,
  async (isOpen) => {
    if (!isOpen) return;
    await nextTick();
    textRef.value?.removeAttribute("aria-describedby");
  },
  { flush: "post" },
);
</script>

<template>
  <span
    ref="rootRef"
    data-slot="ellipsis"
    :class="rootClass"
    :style="rootStyle"
    v-bind="forwardedAttrs"
  >
    <component :is="renderTooltip" v-if="hasTooltip" />
    <component :is="renderText" v-else />
    <span
      v-if="!multiline && hasAfter"
      ref="afterRef"
      data-slot="ellipsis-after"
      :data-hidden="afterHidden ? '' : undefined"
      :inert="afterHidden || undefined"
      :class="afterClass"
      @pointerenter="suppressAfterTooltip"
      @pointerleave="releaseAfterTooltip"
    >
      <slot name="after" :truncated="truncated" :expanded="expanded" :toggle="toggle" />
    </span>
  </span>
</template>
