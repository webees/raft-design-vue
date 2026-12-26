<script setup lang="ts">
import { Primitive } from "reka-ui";
import { cn } from "../../lib/cn";
import { omitAttrs } from "../../lib/attrs";
import { avatarVariants } from "./avatar.variants";

defineOptions({ name: "RaftAvatarGroupButton", inheritAttrs: false });
const attrs = useAttrs();
const { group, groupButton } = avatarVariants();
const rootClass = computed(() => group({ class: cn(groupButton(), attrs.class as string) }));
const asChild = computed(() => Boolean(attrs["as-child"] ?? attrs.asChild));
const as = computed(() => (attrs.as as string | undefined) ?? "button");
const buttonType = computed(() =>
  !asChild.value && as.value === "button"
    ? ((attrs.type as string | undefined) ?? "button")
    : undefined,
);
const rootAttrs = computed(() =>
  omitAttrs(attrs, "class", "type", "as", "asChild", "as-child", "data-slot"),
);
</script>

<template>
  <Primitive
    v-bind="rootAttrs"
    :as="as"
    :as-child="asChild"
    :type="buttonType"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'avatar-group-button'"
    :class="rootClass"
  >
    <slot />
  </Primitive>
</template>
