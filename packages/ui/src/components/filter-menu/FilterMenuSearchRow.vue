<script setup lang="ts">
import { Search } from "lucide-vue-next";
import { isHTMLElement } from "../../lib/owner-window";
import { combobox } from "../combobox/combobox.recipe";
import { filterMenu } from "./filter-menu.recipe";

defineOptions({ name: "RaftFilterMenuSearchRow" });

const props = defineProps<{
  modelValue: string;
  label: string;
  placeholder: string;
  listId: string;
  activeId?: string;
}>();
const emit = defineEmits<{
  "update:modelValue": [value: string];
  keydown: [event: KeyboardEvent];
}>();

const inputEl = ref<HTMLInputElement | null>(null);
const styles = filterMenu();
const listStyles = combobox();
const onInput = (event: Event) => {
  emit("update:modelValue", (event.target as HTMLInputElement).value);
};
const setInput = (element: unknown) => {
  inputEl.value =
    isHTMLElement(element) && element.tagName === "INPUT" ? (element as HTMLInputElement) : null;
};

defineExpose({
  el: inputEl,
  focus: () => inputEl.value?.focus(),
});
</script>

<template>
  <div data-slot="filter-menu-search" :class="listStyles.inputGroup()">
    <Search aria-hidden="true" :class="styles.searchIcon()" />
    <input
      :ref="setInput"
      type="text"
      role="combobox"
      aria-expanded="true"
      aria-autocomplete="list"
      :aria-controls="props.listId"
      :aria-activedescendant="props.activeId"
      :aria-label="props.label"
      :placeholder="props.placeholder"
      autocomplete="off"
      spellcheck="false"
      :class="listStyles.input()"
      :value="props.modelValue"
      @input="onInput"
      @keydown="emit('keydown', $event)"
    />
  </div>
</template>
