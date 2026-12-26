<script setup lang="ts">
import Badge from "../badge/Badge.vue";
import { messageActionCard } from "./message-action-card.recipes";

defineOptions({ name: "RaftMessageActionCardStatus", inheritAttrs: false });

const attrs = useAttrs();

const props = withDefaults(
  defineProps<{
    variant?:
      | "default"
      | "muted"
      | "primary"
      | "you"
      | "busy"
      | "information"
      | "accent"
      | "success"
      | "warning"
      | "danger";
    appearance?: "solid" | "soft" | "outline";
  }>(),
  { variant: "default", appearance: "soft" },
);

const tones = {
  default: "neutral",
  muted: "neutral",
  primary: "primary",
  you: "primary",
  busy: "primary",
  information: "information",
  accent: "accent",
  success: "success",
  warning: "warning",
  danger: "danger",
} as const;

const rootClass = computed(() => {
  const styles = messageActionCard({ tone: tones[props.variant] });
  return styles.headerStatus({ className: styles.status({ className: attrs.class as string }) });
});
</script>

<template>
  <Badge
    v-bind="{ ...attrs, class: undefined }"
    :variant="variant"
    :appearance="appearance"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'message-action-card-status'"
    :class="rootClass"
  >
    <slot />
  </Badge>
</template>
