<script setup lang="ts">
import { SelectTrigger, injectSelectRootContext } from "reka-ui";
import { callHandlers } from "../../lib/call-handlers";
import { select } from "./select.variants";
import {
  provideSelectFit,
  selectItemEntries,
  useSelectChrome,
  useSelectItems,
} from "./select-context";

defineOptions({ name: "RaftSelectTrigger", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
    asChild?: boolean;
    fit?: boolean;
    invalid?: boolean;
  }>(),
  { disabled: false, asChild: false, fit: false, invalid: false },
);

const attrs = useAttrs();
const chrome = useSelectChrome();
const items = useSelectItems();
const root = injectSelectRootContext();
const fitRef = toRef(props, "fit");
provideSelectFit(fitRef);

const styles = computed(() => select({ chrome: chrome.value, fit: props.fit }));
const triggerClass = computed(() => styles.value.trigger({ className: attrs.class as string }));
const contentClass = computed(() => styles.value.triggerContent());
const forwardedAttrs = computed(() => {
  const { onKeydown, ...rest } = attrs;
  return rest;
});

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase()
    .trim();
let search = "";
let searchTimer: ReturnType<typeof setTimeout> | undefined;
let committed = false;

function onKeydown(event: KeyboardEvent) {
  callHandlers(attrs.onKeydown, event);
  if (
    event.defaultPrevented ||
    root.open.value ||
    root.disabled?.value ||
    event.isComposing ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.key.length !== 1 ||
    event.key === " "
  ) {
    return;
  }

  search = normalize(`${search}${event.key}`);
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    search = "";
    committed = false;
  }, 500);

  const match = selectItemEntries(items.value).find((entry) => {
    const label = entry.label == null ? String(entry.value ?? "") : String(entry.label);
    return normalize(label).startsWith(search);
  });
  if (match?.value != null) {
    event.preventDefault();
    const selected = root.modelValue.value;
    const unchanged =
      committed ||
      (Array.isArray(selected) ? selected.includes(match.value) : Object.is(selected, match.value));
    committed = true;
    if (!unchanged) root.onValueChange(match.value);
  }
}

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>

<template>
  <SelectTrigger
    v-bind="{ ...forwardedAttrs, class: undefined }"
    :class="triggerClass"
    :disabled="disabled"
    :as-child="asChild"
    :data-invalid="invalid || undefined"
    :aria-invalid="invalid || undefined"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'select-trigger'"
    @keydown="onKeydown"
  >
    <span
      data-slot="select-trigger-content"
      data-picker-trigger-content="select"
      class="flex min-w-0 flex-1 items-center gap-1.5"
      :class="contentClass"
    >
      <slot />
    </span>
  </SelectTrigger>
</template>
