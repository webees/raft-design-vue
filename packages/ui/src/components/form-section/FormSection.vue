<script setup lang="ts">
import { Primitive } from "reka-ui";
import type { Component, FunctionalComponent, VNodeChild } from "vue";
import { cn } from "../../lib/cn";
import { HelperTextContent, helperTextAttrs, type HelperText } from "../../lib/helper-text";
import Badge from "../badge/Badge.vue";
import { formSection } from "./form-section.variants";

defineOptions({ name: "RaftFormSection", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    title: VNodeChild;
    status?: VNodeChild;
    description?: HelperText;
    as?: string | Component;
    class?: string;
  }>(),
  { as: "section" },
);

const style = formSection();
const attrs = useAttrs();
const slotMap = useSlots();
const RenderNode: FunctionalComponent<{ node?: VNodeChild }> = (nodeProps) =>
  nodeProps.node ?? null;

const rootClass = computed(() => cn(style.root(), props.class));
const noteAttrs = () =>
  helperTextAttrs("FormSection description", props.description ?? slotMap.description?.());
</script>

<template>
  <Primitive
    :as="props.as"
    data-slot="form-section"
    v-bind="{ ...attrs, class: undefined }"
    :class="rootClass"
  >
    <div data-slot="form-section-head" :class="style.head()">
      <div :class="style.titleRow()">
        <h3 data-slot="form-section-title" :class="style.title()">
          <slot name="title"><RenderNode :node="props.title" /></slot>
        </h3>
        <Badge
          v-if="props.status || $slots.status"
          appearance="soft"
          variant="muted"
          class="shrink-0"
          data-slot="form-section-status"
        >
          <slot name="status"><RenderNode :node="props.status" /></slot>
        </Badge>
      </div>
      <p
        v-if="props.description || $slots.description"
        data-slot="form-section-description"
        :class="style.description()"
        v-bind="noteAttrs()"
      >
        <HelperTextContent v-if="props.description" :value="props.description" />
        <HelperTextContent v-else><slot name="description" /></HelperTextContent>
      </p>
    </div>
    <slot />
  </Primitive>
</template>
