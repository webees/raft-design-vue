<script setup lang="ts">
import { ChevronLeft, ChevronRight } from "lucide-vue-next";

import Button from "../button/Button.vue";
import Drawer from "../drawer/Drawer.vue";
import DrawerActions from "../drawer/DrawerActions.vue";
import DrawerBody from "../drawer/DrawerBody.vue";
import DrawerContent from "../drawer/DrawerContent.vue";
import { DrawerFooter, DrawerHeader, DrawerTitle } from "../drawer/parts";
import { isHTMLElement } from "../../lib/owner-window";
import { filterChosenLabels } from "./filter-menu";
import { useFilterMenu } from "./filter-menu-context";
import { filterMenu } from "./filter-menu.recipe";
import FilterValuePane from "./FilterValuePane.vue";

defineOptions({ name: "RaftFilterSheet" });

const context = useFilterMenu("FilterSheet");
const styles = filterMenu();
const titleEl = ref<HTMLElement | null>(null);
const backEl = ref<HTMLElement | null>(null);
const rowsEl = ref<HTMLElement | null>(null);
const shown = ref<string | null | undefined>(undefined);

const field = computed(() =>
  context.sheet.field ? context.fields.find((each) => each.key === context.sheet.field) : undefined,
);
const canGoBack = computed(
  () => Boolean(field.value) && !context.sheet.fromChip && context.fields.length > 1,
);
const applied = computed(() => context.applied());
const initialFocus = () => titleEl.value ?? false;
const finalFocus = () =>
  context.sheet.returnTo?.isConnected ? context.sheet.returnTo : (context.buttonRef.value ?? true);

const elementOf = (target: unknown): HTMLElement | null => {
  if (isHTMLElement(target)) return target;
  if (!target || typeof target !== "object") return null;
  const candidate = target as { $el?: unknown; el?: unknown };
  if (isHTMLElement(candidate.$el)) return candidate.$el;
  return isHTMLElement(candidate.el) ? candidate.el : null;
};
const setTitle = (target: unknown) => {
  titleEl.value = elementOf(target);
};
const setBack = (target: unknown) => {
  backEl.value = elementOf(target);
};
const findRow = (key: string) =>
  Array.from(rowsEl.value?.querySelectorAll<HTMLElement>("[data-field]") ?? []).find(
    (row) => row.dataset.field === key,
  );
const showFields = () => {
  context.sheet.field = null;
};
const openField = (key: string) => {
  context.sheet.field = key;
};
const clearAll = () => {
  titleEl.value?.focus();
  context.clearAll();
};
const onDrawerOpen = (open: boolean) => {
  if (!open) context.sheet.open = false;
};

watch(
  [() => context.sheet.open, () => context.sheet.field],
  async ([open, next]) => {
    if (!open) {
      shown.value = undefined;
      return;
    }
    const previous = shown.value;
    shown.value = next;
    if (previous === undefined || previous === next) return;
    await nextTick();
    const target = next
      ? canGoBack.value
        ? backEl.value
        : titleEl.value
      : previous
        ? findRow(previous)
        : titleEl.value;
    target?.focus();
  },
  { flush: "post" },
);
</script>

<template>
  <Drawer
    :open="context.sheet.open"
    swipe-direction="down"
    @update:open="onDrawerOpen"
  >
    <DrawerContent
      :initial-focus="initialFocus"
      :final-focus="finalFocus"
      data-slot="filter-menu-sheet"
    >
      <DrawerHeader>
        <div v-if="field" :class="styles.sheetTitle()">
          <Button
            v-if="canGoBack"
            :ref="setBack"
            variant="ghost"
            size="icon-md"
            :class="styles.sheetBack()"
            :aria-label="context.messages.back"
            @click="showFields"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <DrawerTitle :ref="setTitle" tabindex="-1" :class="styles.sheetTitleText()">
            {{ field.label }}
          </DrawerTitle>
        </div>
        <div v-else :class="styles.sheetHead()">
          <DrawerTitle :ref="setTitle" tabindex="-1" :class="styles.sheetTitleText()">
            {{ context.messages.button }}
          </DrawerTitle>
          <Button
            v-if="applied.length > 0"
            variant="ghost"
            size="md"
            @click="clearAll"
          >
            {{ context.messages.clearAll }}
          </Button>
        </div>
      </DrawerHeader>
      <DrawerBody>
        <div v-if="field" :class="styles.sheetBody()">
          <FilterValuePane :key="field.key" :field="field" :in-sheet="true" />
        </div>
        <div
          v-else
          ref="rowsEl"
          :class="styles.sheetRows()"
        >
          <button
            v-for="rowField in context.fields"
            :key="rowField.key"
            type="button"
            data-slot="filter-menu-sheet-field"
            :data-field="rowField.key"
            :class="styles.sheetRow()"
            @click="openField(rowField.key)"
          >
            <span v-if="rowField.icon" aria-hidden="true" :class="styles.rowLead()">
              <component :is="() => rowField.icon" />
            </span>
            <span :class="styles.rowText()">{{ rowField.label }}</span>
            <span
              v-if="filterChosenLabels(context.getValue(), rowField).length > 0"
              :class="styles.sheetRowValue()"
            >
              {{
                filterChosenLabels(context.getValue(), rowField).join(", ")
              }}
            </span>
            <ChevronRight aria-hidden="true" :class="styles.chevron()" />
          </button>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <DrawerActions>
          <Button
            variant="primary"
            size="lg"
            @click="context.sheet.open = false"
          >
            {{ context.messages.done }}
          </Button>
        </DrawerActions>
      </DrawerFooter>
    </DrawerContent>
  </Drawer>
</template>
