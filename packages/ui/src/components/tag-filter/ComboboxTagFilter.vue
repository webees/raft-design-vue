<script setup lang="ts">
import type { FunctionalComponent, VNodeChild } from "vue";

import { cn } from "../../lib/cn";
import { toElement } from "../../lib/dom";
import Combobox from "../combobox/Combobox.vue";
import ComboboxClear from "../combobox/ComboboxClear.vue";
import ComboboxContent from "../combobox/ComboboxContent.vue";
import ComboboxEmpty from "../combobox/ComboboxEmpty.vue";
import ComboboxInput from "../combobox/ComboboxInput.vue";
import ComboboxItem from "../combobox/ComboboxItem.vue";
import ComboboxItemIndicator from "../combobox/ComboboxItemIndicator.vue";
import ComboboxList from "../combobox/ComboboxList.vue";
import { isHTMLElement } from "../../lib/owner-window";
import {
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxHeader,
  ComboboxInputGroup,
  ComboboxLabel,
  ComboboxSeparator,
} from "../combobox/parts";
import { combobox as comboboxRecipe } from "../combobox/combobox.recipe";
import { useInFitToolbar } from "../fit-toolbar/fit-toolbar-context";
import { useFitItem } from "../fit-toolbar/use-fit-item";
import { pickerTriggerButton } from "../picker-trigger-button/picker-trigger-button.variants";
import Tooltip from "../tooltip/Tooltip.vue";
import TooltipContent from "../tooltip/TooltipContent.vue";
import TooltipTrigger from "../tooltip/TooltipTrigger.vue";
import type { ComboboxTagFilterGroup, ComboboxTagFilterProps } from "./tag-filter";
import { TRIGGER_ICON } from "./tag-filter";
import { tagFilter } from "./tag-filter.recipe";
import TagFilter from "./TagFilter.vue";
import TagFilterClear from "./TagFilterClear.vue";
import TagFilterMore from "./TagFilterMore.vue";
import TagFilterTag from "./TagFilterTag.vue";
import TagFilterTrigger from "./TagFilterTrigger.vue";
import { useResponsiveTagCount } from "./use-responsive-tag-count";

defineOptions({ name: "RaftComboboxTagFilter", inheritAttrs: false });

type Props = Omit<ComboboxTagFilterProps<string>, "items" | "groups" | "value"> & {
  items?: readonly string[];
  groups?: readonly ComboboxTagFilterGroup<string>[];
  value?: string[];
};

const props = withDefaults(defineProps<Props>(), {
  value: () => [],
  disabled: false,
  maxTagCount: "responsive",
  clearable: true,
  open: undefined,
  className: undefined,
  popupClassName: undefined,
});
const attrs = useAttrs();

const inFitToolbar = useInFitToolbar();
const fitItem = inFitToolbar
  ? useFitItem({ tags: () => props.tagsOrder, label: () => props.labelOrder })
  : null;
const nameGone = computed(() => inFitToolbar && (fitItem?.taken("label") ?? false));
const responsive = computed(() => props.maxTagCount === "responsive");
const wrap = computed(() => props.maxTagCount === "none");
const tagLabel = (v: string) => (props.tagLabelOf ? props.tagLabelOf(v) : props.labelOf(v));

const { rootRef, measureRef, fit } = useResponsiveTagCount(
  () => responsive.value && props.value.length > 0,
  () => props.value.length,
  () => inFitToolbar,
  () => props.value.map(tagLabel).join("\u0000"),
);
const setMeasure = (element: unknown) => {
  measureRef.value = isHTMLElement(element) ? element : null;
};
const shown = computed(() =>
  responsive.value
    ? fit()
    : typeof props.maxTagCount === "number"
      ? Math.min(props.maxTagCount, props.value.length)
      : props.value.length,
);
const hidden = computed(() => props.value.length - shown.value);
const folds = computed(() => inFitToolbar && props.value.length > 1);
const valueLabel = computed(() =>
  props.value.length ? props.valueLabel(props.value.map(props.labelOf)) : props.name,
);
const query = ref("");
const setQuery = (event: Event) => {
  query.value = (event.target as HTMLInputElement).value;
};
const searchActive = computed(() => Boolean(props.search) && query.value.trim() !== "");

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
const matches = (value: string) => {
  if (!searchActive.value) return true;
  const text = props.searchTextOf ? props.searchTextOf(value) : props.labelOf(value);
  return normalize(text).includes(normalize(query.value));
};

const groups = computed(() =>
  props.groups
    ? props.groups.map((group, index) => ({
        key: String(index),
        label: group.label,
        items: group.items,
      }))
    : null,
);
const visibleGroups = computed(() =>
  groups.value
    ?.map((group) => ({ ...group, items: group.items.filter(matches) }))
    .filter((group) => group.items.length > 0),
);
const visibleItems = computed(() =>
  groups.value
    ? (visibleGroups.value ?? []).flatMap((group) => group.items)
    : (props.items ?? []).filter(matches),
);

const comboboxEl = ref<{ highlightFirstItem?: () => void } | null>(null);
watch([query, visibleItems], async () => {
  if (!searchActive.value) return;
  await nextTick();
  comboboxEl.value?.highlightFirstItem?.();
});

const handleValue = (next: string | string[] | null) => {
  props.onValueChange(Array.isArray(next) ? next.slice() : next == null ? [] : [next]);
  query.value = "";
};
const handleOpenChange = (open: boolean) => {
  if (!open) query.value = "";
  props.onOpenChange?.(open);
};
watch(
  () => props.open,
  (open) => {
    if (!open) query.value = "";
  },
);

let interactionPointer = "";
let suppressTouchFocus = false;
const notePointer = (event: PointerEvent) => {
  interactionPointer = event.pointerType;
};
const noteKey = () => {
  interactionPointer = "keyboard";
};
const onOpenChange = (open: boolean) => {
  if (open) suppressTouchFocus = interactionPointer === "touch" || interactionPointer === "pen";
  else suppressTouchFocus = false;
  handleOpenChange(open);
};
const onSearchFocus = () => {
  if (!suppressTouchFocus) return;
  suppressTouchFocus = false;
  rootRef.value?.querySelector<HTMLElement>("[data-slot=tag-filter-trigger]")?.focus();
};
const allowSearchFocus = () => {
  suppressTouchFocus = false;
};

const setRoot = (value: unknown) => {
  const el = toElement(value);
  rootRef.value = el;
  if (fitItem) fitItem.ref.value = el;
};

const fitProps = computed(() => (fitItem ? fitItem.props.value : undefined));

const OptionContent: FunctionalComponent<{
  value: string;
  render?: (value: string) => VNodeChild;
  label: string;
}> = (p) => (p.render ? p.render(p.value) : h("span", { class: "truncate" }, p.label));

const iconNode = computed(() => (props.icon ? () => props.icon : null));

const { trigger, more, clear: clearSlot } = tagFilter();
const tagClasses = comboboxRecipe();

const triggerContent = () => [
  props.icon ?? null,
  h("span", { class: "min-w-0 truncate in-data-fit-label:hidden" }, props.name),
];
</script>

<template>
  <div
    v-bind="{ ...attrs, class: undefined }"
    :class="cn('contents', attrs.class as string)"
    @pointerdown.capture="notePointer"
    @keydown.capture="noteKey"
  >
    <Combobox
      ref="comboboxEl"
      multiple
      ignore-filter
      :model-value="props.value"
      :open="props.open"
      :disabled="props.disabled"
      @update:model-value="handleValue"
      @update:open="onOpenChange"
    >
      <TagFilter
        :ref="setRoot"
        v-bind="fitProps"
        :name="props.name"
        :wrap="wrap"
        :class="props.className"
        :data-testid="props.testId"
        :data-fit-needs-icon="inFitToolbar ? TRIGGER_ICON : undefined"
      >
        <Tooltip v-if="inFitToolbar" :disabled="!nameGone">
          <TooltipTrigger as-child>
            <TagFilterTrigger
              :value-label="valueLabel"
              :title="nameGone ? undefined : valueLabel"
              data-slot="tag-filter-trigger"
              :data-testid="props.testId ? `${props.testId}-trigger` : undefined"
            >
              <component :is="triggerContent" />
            </TagFilterTrigger>
          </TooltipTrigger>
          <TooltipContent>{{ valueLabel }}</TooltipContent>
        </Tooltip>
        <TagFilterTrigger
          v-else
          :value-label="valueLabel"
          data-slot="tag-filter-trigger"
          :data-testid="props.testId ? `${props.testId}-trigger` : undefined"
        >
          <component :is="triggerContent" />
        </TagFilterTrigger>
        <TagFilterTag
          v-for="(v, index) in props.value.slice(0, shown)"
          :key="v"
          :value="v"
          :remove-label="props.removeLabel(props.labelOf(v))"
          :title="props.tagLabelOf ? props.labelOf(v) : undefined"
          :class="inFitToolbar && index > 0 ? 'in-data-fit-tags:hidden' : undefined"
        >
          {{ tagLabel(v) }}
        </TagFilterTag>
        <TagFilterMore
          v-if="hidden > 0"
          :count="hidden"
          :class="folds ? 'in-data-fit-tags:hidden' : undefined"
        />
        <TagFilterMore
          v-if="folds"
          :count="props.value.length - 1"
          class="hidden in-data-fit-tags:block"
        />
        <TagFilterClear
          v-if="props.clearable && props.value.length > 0"
          :aria-label="props.clearFilterLabel"
        />
      </TagFilter>
      <div
        v-if="responsive && props.value.length > 0"
        :ref="setMeasure"
        aria-hidden="true"
        class="pointer-events-none invisible fixed left-[-9999px] top-0 flex w-max gap-1"
        data-slot="tag-filter-ruler"
      >
        <span
          data-measure="fixed"
          data-has-value=""
          :class="pickerTriggerButton({ className: trigger() })"
        >
          <component :is="iconNode" v-if="iconNode" />
          <span>{{ props.name }}</span>
        </span>
        <span
          v-for="v in props.value"
          :key="v"
          data-measure="tag"
          data-size="sm"
          :class="tagClasses.chip()"
        >
          <span>{{ tagLabel(v) }}</span>
          <span :class="tagClasses.chipRemove()" />
        </span>
        <span data-measure="more" :class="more()">
          <span :class="tagClasses.triggerCount()">+{{ props.value.length }}</span>
        </span>
        <span v-if="props.clearable" data-measure="fixed" :class="clearSlot()" />
      </div>
      <ComboboxContent
        align="start"
        side="bottom"
        :anchor="rootRef"
        :class="cn('w-60', props.popupClassName)"
      >
        <ComboboxHeader>
          <ComboboxLabel>{{ props.name }}</ComboboxLabel>
          <ComboboxClear v-if="props.value.length">
            {{ props.clearLabel }}
          </ComboboxClear>
        </ComboboxHeader>
        <ComboboxSeparator />
        <ComboboxInputGroup v-if="props.search">
          <ComboboxInput
            :aria-label="props.search.label"
            :placeholder="props.search.placeholder"
            :model-value="query"
            @input="setQuery"
            @focus="onSearchFocus"
            @pointerdown="allowSearchFocus"
          />
        </ComboboxInputGroup>
        <ComboboxList>
          <template v-if="visibleGroups">
            <template v-for="(group, index) in visibleGroups" :key="group.key">
              <ComboboxSeparator
                v-if="index > 0"
                data-slot="tag-filter-group-separator"
                class="-mx-1 my-1"
              />
              <ComboboxGroup>
                <ComboboxGroupLabel v-if="group.label">{{ group.label }}</ComboboxGroupLabel>
                <ComboboxItem v-for="v in group.items" :key="v" :value="v">
                  <OptionContent :value="v" :render="props.renderItem" :label="props.labelOf(v)" />
                  <ComboboxItemIndicator />
                </ComboboxItem>
              </ComboboxGroup>
            </template>
          </template>
          <template v-else>
            <ComboboxItem v-for="v in visibleItems" :key="v" :value="v">
              <OptionContent :value="v" :render="props.renderItem" :label="props.labelOf(v)" />
              <ComboboxItemIndicator />
            </ComboboxItem>
          </template>
        </ComboboxList>
        <ComboboxEmpty v-if="props.search && props.emptyLabel">
          {{ props.emptyLabel }}
        </ComboboxEmpty>
      </ComboboxContent>
    </Combobox>
  </div>
</template>
