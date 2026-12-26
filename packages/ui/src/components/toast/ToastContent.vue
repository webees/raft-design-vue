<script setup lang="ts">
import { toast as toastStyles } from "./toast.recipe";

defineOptions({ name: "RaftToastContent", inheritAttrs: false });

const props = defineProps<{ class?: string }>();
const attrs = useAttrs();
const element = ref<HTMLElement | null>(null);
const hasIcon = ref(false);
const hasDescription = ref(false);
const hasActions = ref(false);

function measure() {
  const el = element.value;
  if (!el) return;
  hasIcon.value = Boolean(el.querySelector('[data-slot="toast-icon"]'));
  hasDescription.value = Boolean(el.querySelector('[data-slot="toast-description"]'));
  hasActions.value = Boolean(el.querySelector('[data-slot="toast-actions"]'));
}

onMounted(measure);
onUpdated(measure);
</script>

<template>
  <div
    ref="element"
    v-bind="attrs"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'toast-content'"
    :data-has-icon="(attrs['data-has-icon'] as string | undefined) ?? (hasIcon ? '' : undefined)"
    :data-has-description="
      (attrs['data-has-description'] as string | undefined) ??
      (hasDescription ? '' : undefined)
    "
    :data-has-actions="
      (attrs['data-has-actions'] as string | undefined) ?? (hasActions ? '' : undefined)
    "
    :class="toastStyles().content({ class: props.class })"
  >
    <slot />
  </div>
</template>
