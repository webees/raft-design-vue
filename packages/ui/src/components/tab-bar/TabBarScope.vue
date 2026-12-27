<script setup lang="ts">
import { computed, provide } from "vue";

import { tabBarKey, type TabBarState } from "./tab-bar-context";

defineOptions({ name: "RaftTabBarScope" });

const props = defineProps<{ state: TabBarState }>();

provide(
  tabBarKey,
  computed(() => props.state),
);
</script>

<template>
  <slot />
</template>
