<script setup lang="ts">
import type { CSSProperties, StyleValue } from "vue";
import { Primitive } from "reka-ui";
import { avatarVariants, type AvatarBadgePosition } from "./avatar.variants";
import { PRESENCE_COLOR, type Presence } from "../../lib/presence";
import { cn } from "../../lib/cn";
import type { AvatarBadgeOffset } from "./avatar.types";

defineOptions({ name: "RaftAvatarBadge", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    presence?: Presence;
    offset?: AvatarBadgeOffset;
    position?: AvatarBadgePosition;
    as?: string;
    asChild?: boolean;
  }>(),
  { presence: "online", offset: undefined, as: "span", asChild: false },
);

const attrs = useAttrs();
const slots = useSlots();
const customRender = computed(() => Boolean(slots.default) || props.as !== "span" || props.asChild);
const badgeClass = computed(() => {
  const styles = avatarVariants({ position: props.position });
  return styles.badge({
    className: customRender.value
      ? (attrs.class as string | undefined)
      : cn(
          styles.dot({
            className: [PRESENCE_COLOR[props.presence], attrs.class as string | undefined],
          }),
        ),
  });
});
const toCssLength = (value: string | number) => (typeof value === "number" ? `${value}px` : value);
const badgeStyle = computed<CSSProperties | undefined>(() =>
  props.offset
    ? {
        top: toCssLength(props.offset[1]),
        left: toCssLength(props.offset[0]),
        right: "auto",
        bottom: "auto",
        translate: "-50% -50%",
      }
    : undefined,
);
const rootStyle = computed<StyleValue>(() => {
  if (!badgeStyle.value) return attrs.style as StyleValue;
  return attrs.style ? [badgeStyle.value, attrs.style as StyleValue] : badgeStyle.value;
});
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    v-bind="{ ...attrs, class: undefined, style: undefined }"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'avatar-badge'"
    :class="badgeClass"
    :style="rootStyle"
  >
    <slot v-if="slots.default" />
  </Primitive>
</template>
