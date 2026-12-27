<script setup lang="ts">
import { DropdownMenuItem } from "reka-ui";
import { dropdownMenu } from "./dropdown-menu.variants";
import { omitAttrs } from "../../lib/attrs";

defineOptions({ name: "RaftDropdownMenuLinkItem", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    href?: string;
    target?: string;
    rel?: string;
    current?: boolean;
    disabled?: boolean;
  }>(),
  { href: undefined, target: undefined, rel: undefined, current: false, disabled: false },
);

const attrs = useAttrs();
const styles = dropdownMenu();
const itemClass = computed(() => styles.radioItem({ class: attrs.class as string | undefined }));
const linkAttrs = computed(() => omitAttrs(attrs, "class"));
const ariaCurrent = computed<
  "page" | "step" | "location" | "date" | "time" | "true" | "false" | boolean | undefined
>(
  () =>
    (linkAttrs.value["aria-current"] as
      | "page"
      | "step"
      | "location"
      | "date"
      | "time"
      | "true"
      | "false"
      | boolean
      | undefined) ?? (props.current ? "page" : undefined),
);
const ariaDisabled = computed<boolean | "true" | "false" | undefined>(
  () =>
    (linkAttrs.value["aria-disabled"] as boolean | "true" | "false" | undefined) ??
    (props.disabled || undefined),
);
</script>

<template>
  <DropdownMenuItem as-child :disabled="props.disabled">
    <a
      v-bind="linkAttrs"
      :data-slot="
        (linkAttrs['data-slot'] as string | undefined) ?? 'dropdown-menu-link-item'
      "
      :href="props.href"
      :target="props.target"
      :rel="props.rel"
      :aria-current="ariaCurrent"
      :aria-disabled="ariaDisabled"
      :data-checked="
        (linkAttrs['data-checked'] as string | undefined) ??
        (props.current ? '' : undefined)
      "
      :class="itemClass"
      @click="props.disabled && $event.preventDefault()"
    >
      <span :class="styles.radioLabel()">
        <slot />
      </span>
      <span v-if="props.current" :class="styles.indicator()">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" class="size-3 shrink-0">
          <g
            fill="none"
            stroke="currentColor"
            stroke-width="1"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M1.75 6.41 4.4 9.25 10.25 2.99" />
          </g>
        </svg>
      </span>
    </a>
  </DropdownMenuItem>
</template>
