<script setup lang="ts">
import MenuScroll from "./MenuScroll.vue";

defineOptions({ name: "RaftMenuScrollContent", inheritAttrs: false });

defineProps<{ slotPrefix: string }>();
</script>

<template>
  <div v-bind="$attrs" :data-slot="`${slotPrefix}-content`">
    <MenuScroll :slot-prefix="slotPrefix">
      <slot />
    </MenuScroll>
  </div>
</template>
