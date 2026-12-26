<script setup lang="ts">
import { messageList } from "./message-list.recipe";

defineOptions({ name: "RaftMessageListDateDivider", inheritAttrs: false });

defineProps<{ class?: string }>();
const attrs = useAttrs();
const slots = messageList();
</script>

<template>
  <div
    v-bind="attrs"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'message-list-date-divider'"
    :class="slots.dateDividerRoot({ className: $props.class })"
  >
    <div aria-hidden :class="slots.dateDividerRule()" />
    <span :class="slots.dateDividerChip()"><slot /></span>
    <div aria-hidden :class="slots.dateDividerRule()" />
  </div>
</template>
