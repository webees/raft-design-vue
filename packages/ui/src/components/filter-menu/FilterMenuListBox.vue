<script setup lang="ts">
import { cn } from "../../lib/cn";
import { isHTMLElement } from "../../lib/owner-window";
import { combobox } from "../combobox/combobox.recipe";
import ScrollAreaGutters from "../scroll-area/ScrollAreaGutters.vue";
import { useScrollAreaContainer } from "../scroll-area/use-scroll-area-container";
import { filterMenu } from "./filter-menu.recipe";

defineOptions({ name: "RaftFilterMenuListBox", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    id: string;
    ariaLabel: string;
    activeId?: string;
    tabbable?: boolean;
    multiselectable?: boolean;
  }>(),
  { tabbable: false, multiselectable: false },
);
const emit = defineEmits<{ keydown: [event: KeyboardEvent] }>();

const styles = filterMenu();
const listStyles = combobox();
const area = useScrollAreaContainer({
  guttersPosition: "absolute",
  overscroll: "contain",
});
const frameClass = computed(() => cn(styles.listFrame(), area.blockClassName.value));
const frameStyle = computed(() => area.blockStyle.value);
const listClass = computed(() =>
  cn(area.scroller.value, styles.list(), listStyles.list(), "max-h-none"),
);
const setFrame = (element: unknown) => {
  area.frameRef.value = isHTMLElement(element) ? element : null;
};

defineExpose({
  el: area.containerRef,
  focus: () => area.containerRef.value?.focus(),
});
</script>

<template>
  <div
    :ref="setFrame"
    data-slot="filter-menu-list-frame"
    :class="frameClass"
    :style="frameStyle"
  >
    <div
      :id="props.id"
      :ref="area.setContainer"
      role="listbox"
      :aria-label="props.ariaLabel"
      :aria-activedescendant="props.activeId"
      :aria-multiselectable="props.multiselectable ? true : undefined"
      :tabindex="props.tabbable ? 0 : -1"
      data-slot="filter-menu-list"
      :class="listClass"
      @keydown="emit('keydown', $event)"
    >
      <slot />
    </div>
    <ScrollAreaGutters :binding="area.binding" />
  </div>
</template>
