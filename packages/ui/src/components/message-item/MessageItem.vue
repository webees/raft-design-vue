<script setup lang="ts">
import { Primitive } from "reka-ui";

import { toElement } from "../../lib/dom";
import { ownerWindow } from "../../lib/owner-window";
import { messageItem } from "./message-item.recipe";
import { provideMessageItemLabels, type MessageItemLabelPart } from "./message-item-context";

defineOptions({ name: "RaftMessageItem", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    as?: string;
    asChild?: boolean;
    class?: string;
    compact?: boolean;
    located?: boolean;
    role?: string;
    ariaLabel?: string;
    ariaLabelledby?: string;
  }>(),
  { as: "div", asChild: false },
);
const attrs = useAttrs();

const parts: Record<MessageItemLabelPart, string[]> = { sender: [], time: [] };
let root: HTMLElement | null = null;
let mutations: MutationObserver | null = null;
let wroteRole = false;
let wroteLabelledBy: string | null = null;

function syncLabels() {
  const el = root;
  if (!el) return;
  const ids = [...parts.sender, ...parts.time].join(" ");
  const attrRole = el.getAttribute("role") ?? undefined;
  const attrLabelledBy = el.getAttribute("aria-labelledby") ?? undefined;
  const attrLabel = el.getAttribute("aria-label") ?? undefined;
  const consumerRole = props.role ?? (wroteRole && attrRole === "article" ? undefined : attrRole);
  const consumerLabelledBy =
    props.ariaLabelledby ??
    (wroteLabelledBy !== null && attrLabelledBy === wroteLabelledBy ? undefined : attrLabelledBy);
  const consumerLabel = props.ariaLabel ?? attrLabel;
  if (consumerRole === undefined) {
    const named = ids !== "" || consumerLabel !== undefined || consumerLabelledBy !== undefined;
    if (named) {
      if (el.getAttribute("role") !== "article") el.setAttribute("role", "article");
      wroteRole = true;
    } else {
      if (el.hasAttribute("role")) el.removeAttribute("role");
      wroteRole = false;
    }
  } else {
    wroteRole = false;
  }
  if (consumerLabelledBy === undefined) {
    const nameable =
      consumerRole === undefined || !["none", "presentation", "generic"].includes(consumerRole);
    if (consumerLabel === undefined && nameable && ids) {
      if (el.getAttribute("aria-labelledby") !== ids) {
        el.setAttribute("aria-labelledby", ids);
      }
      wroteLabelledBy = ids;
    } else {
      if (el.hasAttribute("aria-labelledby")) el.removeAttribute("aria-labelledby");
      wroteLabelledBy = null;
    }
  } else {
    wroteLabelledBy = null;
  }
}

function setRoot(value: unknown) {
  const element = toElement<HTMLElement>(value);
  if (!element || element === root) return;
  mutations?.disconnect();
  root = element;
  mutations = new (ownerWindow(element).MutationObserver)(syncLabels);
  mutations.observe(element, {
    attributeFilter: ["role", "aria-label", "aria-labelledby"],
    attributes: true,
  });
  syncLabels();
}

provideMessageItemLabels((part, id) => {
  parts[part].push(id);
  syncLabels();
  return () => {
    const index = parts[part].indexOf(id);
    if (index !== -1) parts[part].splice(index, 1);
    syncLabels();
  };
}, syncLabels);

const rootClass = computed(() =>
  messageItem({ compact: props.compact }).root({ className: props.class }),
);

onMounted(syncLabels);
onUpdated(syncLabels);
onBeforeUnmount(() => {
  mutations?.disconnect();
});
onUnmounted(() => {
  mutations = null;
  root = null;
});
</script>

<template>
  <Primitive
    :ref="setRoot"
    :as="as"
    :as-child="asChild"
    v-bind="attrs"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'message-item'"
    data-message-item=""
    :data-compact="(attrs['data-compact'] as string | undefined) ?? (compact ? 'true' : undefined)"
    :data-located="(attrs['data-located'] as string | undefined) ?? (located ? '' : undefined)"
    :class="rootClass"
    :role="role"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
  >
    <slot />
  </Primitive>
</template>
