<script setup lang="ts">
import AvatarBadge from "../avatar/AvatarBadge.vue";
import { messageItem } from "./message-item.recipe";

defineOptions({ name: "RaftMessageItemDelegatedAvatar", inheritAttrs: false });

const props = withDefaults(
  defineProps<{ as?: string; asChild?: boolean; class?: string; deleted?: boolean }>(),
  { as: "span", asChild: false },
);
const attrs = useAttrs();
const classes = computed(() => messageItem().delegatedAvatar({ className: props.class }));
const ariaHidden = computed(() => (attrs["aria-hidden"] as string | boolean | undefined) ?? "true");
</script>

<template>
  <AvatarBadge
    :as="as"
    :as-child="asChild"
    v-bind="{ ...attrs, class: undefined }"
    :aria-hidden="ariaHidden"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'message-item-delegated-avatar'"
    :data-deleted="(attrs['data-deleted'] as string | undefined) ?? (deleted ? '' : undefined)"
    :class="classes"
  >
    <slot />
  </AvatarBadge>
</template>
