<script setup lang="ts">
import { mobileNav } from "./mobile-nav.recipe";
import { useTapActivation } from "../../lib/tap-activation";

defineOptions({ name: "RaftMobileNavItem", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    selected?: boolean;
    disabled?: boolean;
    /** Render a real `<button>`; set false for a non-native button (e.g. inside a link). */
    nativeButton?: boolean;
    class?: string;
  }>(),
  { selected: false, disabled: false, nativeButton: true },
);

const attrs = useAttrs();
const tapRef = useTapActivation();
const classes = computed(() => mobileNav().item({ class: props.class }));

function handleKeydown(event: KeyboardEvent) {
  if (props.nativeButton || props.disabled || event.repeat || event.defaultPrevented) return;
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).click();
}

function blockDisabledClick(event: MouseEvent) {
  if (props.nativeButton || !props.disabled) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}
</script>

<template>
  <component
    :is="nativeButton ? 'button' : 'span'"
    :ref="tapRef"
    v-bind="attrs"
    :type="(attrs.type as string | undefined) ?? (nativeButton ? 'button' : undefined)"
    :role="
      nativeButton
        ? (attrs.role as string | undefined)
        : ((attrs.role as string | undefined) ?? 'button')
    "
    :tabindex="(attrs.tabindex as string | undefined) ?? (nativeButton ? undefined : disabled ? -1 : 0)"
    :disabled="nativeButton ? disabled : undefined"
    :aria-disabled="
      (attrs['aria-disabled'] as string | undefined) ??
      (!nativeButton && disabled ? 'true' : undefined)
    "
    :aria-pressed="(attrs['aria-pressed'] as string | undefined) ?? (nativeButton ? selected : undefined)"
    :data-selected="(attrs['data-selected'] as string | undefined) ?? (selected ? 'true' : undefined)"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'mobile-nav-item'"
    :class="classes"
    @keydown.capture="handleKeydown"
    @click.capture="blockDisabledClick"
  >
    <slot />
  </component>
</template>
