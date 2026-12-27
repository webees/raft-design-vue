<script setup lang="ts">
import type { Component } from "vue";
import { FieldRoot } from "reka-ui";
import { cn } from "../../lib/cn";
import { fieldVariants } from "./field.variants";
import { provideFieldContext } from "./field-context";

defineOptions({ name: "RaftField", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    id?: string;
    name?: string;
    disabled?: boolean;
    required?: boolean;
    invalid?: boolean;
    dirty?: boolean;
    touched?: boolean;
    validate?: (
      value: unknown,
      formValues: Record<string, unknown>,
    ) => string | string[] | null | undefined | Promise<string | string[] | null | undefined>;
    validationMode?: "onSubmit" | "onBlur" | "onChange";
    validationDebounceTime?: number;
    as?: string | Component;
    asChild?: boolean;
    size?: "sm" | "md";
  }>(),
  {
    as: "div",
    asChild: false,
    dirty: void 0,
    touched: void 0,
    disabled: false,
    invalid: false,
    required: false,
    size: "md",
  },
);

const attrs = useAttrs();
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const generatedId = useId();
const controlId = computed(() => props.id ?? `raft-field-${generatedId}`);
const controlOverride = ref<string | undefined>();
const descriptionOverride = ref<string | undefined>();
const errorOverride = ref<string | undefined>();

provideFieldContext({
  get controlId() {
    return controlOverride.value ?? controlId.value;
  },
  get descriptionId() {
    return descriptionOverride.value ?? `${controlOverride.value ?? controlId.value}-description`;
  },
  get errorId() {
    return errorOverride.value ?? `${controlOverride.value ?? controlId.value}-error`;
  },
  get disabled() {
    return props.disabled;
  },
  get invalid() {
    return props.invalid;
  },
  get size() {
    return props.size;
  },
  registerControlId(id) {
    controlOverride.value = id;
  },
  registerDescriptionId(id) {
    descriptionOverride.value = id;
  },
  registerErrorId(id) {
    errorOverride.value = id;
  },
});

const rootClass = computed(() => fieldVariants().root({ className: cn(attrs.class) }));
</script>

<template>
  <FieldRoot
    :as="as"
    :as-child="asChild"
    :name="name"
    :disabled="disabled"
    :required="required"
    :invalid="invalid"
    :dirty="dirty"
    :touched="touched"
    :validate="validate"
    :validation-mode="validationMode"
    :validation-debounce-time="validationDebounceTime"
    data-slot="field"
    v-bind="restAttrs"
    :class="rootClass"
  >
    <slot />
  </FieldRoot>
</template>
