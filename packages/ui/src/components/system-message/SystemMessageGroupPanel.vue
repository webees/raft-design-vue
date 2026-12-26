<script setup lang="ts">
import { CollapsibleContent } from "reka-ui";

defineOptions({ name: "RaftSystemMessageGroupPanel", inheritAttrs: false });

const attrs = useAttrs();
</script>

<template>
  <CollapsibleContent
    v-bind="attrs"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'system-message-group-panel'"
  >
    <slot />
  </CollapsibleContent>
</template>
