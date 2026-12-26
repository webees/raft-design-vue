<script setup lang="ts">
import { PopoverRoot } from "reka-ui";
import { useIsControlled } from "../../lib/use-controlled-state";
import { provideMobileNavServer } from "./mobile-nav-server-context";

defineOptions({ name: "RaftMobileNavServerPopover", inheritAttrs: false });

const props = withDefaults(
  defineProps<{ modal?: boolean; open?: boolean; defaultOpen?: boolean }>(),
  { modal: false },
);

const emit = defineEmits<{ "update:open": [value: boolean] }>();
const attrs = useAttrs();
const controlled = useIsControlled("open");
const innerOpen = ref(props.defaultOpen ?? false);
const isOpen = computed(() => (controlled.value ? props.open === true : innerOpen.value));
const openType = ref<"touch" | "keyboard" | "mouse">("keyboard");
const triggerRef = ref<HTMLElement | null>(null);
const setOpen = (value: boolean) => {
  if (!controlled.value) innerOpen.value = value;
  emit("update:open", value);
};

watch(isOpen, (open) => {
  if (!open) openType.value = "keyboard";
});

provideMobileNavServer({ open: isOpen, openType, setOpen, triggerRef });
const rootProps = computed(() => {
  const { open: _open, ...rest } = attrs as Record<string, unknown>;
  return rest;
});
</script>

<template>
  <PopoverRoot
    v-bind="rootProps"
    :modal="modal"
    :open="isOpen"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'mobile-nav-server-popover'"
    @update:open="setOpen"
  >
    <slot />
  </PopoverRoot>
</template>
