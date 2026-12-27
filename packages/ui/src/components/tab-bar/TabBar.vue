<script setup lang="ts">
import { ChevronDown, Maximize2, Minimize2, Plus } from "lucide-vue-next";
import { Fragment, isVNode, type Component, type VNodeChild } from "vue";

import { ownerWindow } from "../../lib/owner-window";
import { Button } from "../button/index";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItemCount,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../dropdown-menu/index";
import { PanelAction, PanelToggleAction } from "../panel/index";
import { Status } from "../status/index";
import { Tabs, TabsList } from "../tabs/index";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip/index";
import { createFitGuard } from "./fit-tabs";
import { NO_FIT, measureAndFit, type BarFit } from "./tab-bar-measure";
import { tabBar } from "./tab-bar.recipe";
import TabBarScope from "./TabBarScope.vue";
import {
  DEFAULT_TAB_BAR_MESSAGES,
  TAB_DROP_GAP,
  listedTabs,
  tabItems,
  type TabBarOwnProps,
} from "./tab-bar";
import { tabBarKey, type TabBarItem, type TabBarState } from "./tab-bar-context";

defineOptions({ name: "RaftTabBar", inheritAttrs: false });

const props = withDefaults(defineProps<TabBarOwnProps>(), {
  density: "regular",
  insertAt: null,
  mergedInsertAt: null,
  maximized: false,
});

/** The gap between the bar's parts (`gap-1`). */
const BAR_GAP = 4;
/** The All tabs button's width before it was first measured. */
const OVERFLOW_ESTIMATE = 116;
const OVERFLOW_ESTIMATE_COMPACT = 56;

const attrs = useAttrs();
const slots = useSlots();
const m = computed(() => ({ ...DEFAULT_TAB_BAR_MESSAGES, ...props.messages }));
const styles = tabBar();
const compact = computed(() => props.density === "compact");
const registry = shallowReactive(new Map<string, TabBarItem>());

const bar = computed<TabBarState>(() => ({
  value: props.value,
  density: props.density,
  registry,
}));
const mergedBar = computed<TabBarState>(() => ({ ...bar.value, merged: true }));

provide(tabBarKey, bar);

const rootRef = ref<HTMLElement | null>(null);
const areaRef = ref<HTMLElement | null>(null);
const fit = ref<BarFit>(NO_FIT);
const line = ref<number | null>(null);

const allTabs = computed(() =>
  listedTabs(
    [
      ...tabItems(slots.default?.() ?? []),
      ...tabItems(slots.merged?.() ?? [], "merged"),
      ...tabItems(slots.squeezed?.() ?? [], "squeezed"),
    ],
    registry,
    fit.value.order,
  ),
);
// All tabs lists the bar's own tabs, then, after a divider, its merged ones, then, after another, the squeezed ones.
const ownTabs = computed(() => allTabs.value.filter((item) => !item.merged && !item.squeezed));
const mergedTabs = computed(() => allTabs.value.filter((item) => item.merged));
const squeezedTabs = computed(() => allTabs.value.filter((item) => item.squeezed));
const hiddenNew = computed(() =>
  allTabs.value.some(
    (item) => fit.value.hidden.includes(item.value) && (item.unread || item.unreadDot),
  ),
);

type MenuEntry = { divider: true; key: string } | { divider: false; key: string; item: TabBarItem };

const menuEntries = computed<MenuEntry[]>(() => {
  const entries: MenuEntry[] = [];
  const push = (items: TabBarItem[]) => {
    for (const item of items) {
      entries.push({ divider: false, key: `item:${item.value}`, item });
    }
  };
  push(ownTabs.value);
  if (ownTabs.value.length && mergedTabs.value.length) {
    entries.push({ divider: true, key: "divider:merged" });
  }
  push(mergedTabs.value);
  if ((ownTabs.value.length || mergedTabs.value.length) && squeezedTabs.value.length) {
    entries.push({ divider: true, key: "divider:squeezed" });
  }
  push(squeezedTabs.value);
  return entries;
});

const itemAria = (item: TabBarItem) =>
  [item.label, item.unread ? m.value.unread(item.unread) : item.unreadDot ? m.value.unreadDot : ""]
    .filter(Boolean)
    .join(", ");

const iconNode = (icon: unknown): VNodeChild => {
  if (Array.isArray(icon)) return h(Fragment, null, icon.map(iconNode));
  if (icon == null || typeof icon === "boolean") return null;
  if (isVNode(icon) || typeof icon === "string" || typeof icon === "number") {
    return icon;
  }
  return h(icon as Component);
};

let overflowWidth = 0;
let release: number | undefined;
let releaseWindow: (Window & typeof globalThis) | undefined;
const guard = createFitGuard();
let observer: ResizeObserver | undefined;
let fonts: FontFaceSet | undefined;
let onFonts: (() => void) | undefined;

const refit = () => {
  const area = areaRef.value;
  if (!area) return;
  const button = rootRef.value?.querySelector<HTMLElement>("[data-tab-overflow]");
  if (button?.offsetWidth) overflowWidth = button.offsetWidth;
  const reserve =
    (overflowWidth || (compact.value ? OVERFLOW_ESTIMATE_COMPACT : OVERFLOW_ESTIMATE)) + BAR_GAP;
  const shown = fit.value.overflow;
  const view = ownerWindow(area);
  const now = view.performance.now();
  let next = measureAndFit(area, reserve, shown, guard.holding(now));
  if (next.overflow !== shown && guard.change(now)) {
    // All tabs kept showing and hiding: the fit is chasing its own output.
    if (guard.tripped)
      console.warn(`TabBar "${props.label}": the fit kept changing; holding All tabs`);
    if (!next.overflow) next = measureAndFit(area, reserve, shown, true);
    releaseWindow?.clearTimeout(release);
    releaseWindow = view;
    release = view.setTimeout(() => refit(), guard.windowMs + 50);
  }
  const current = fit.value;
  if (
    current.overflow === next.overflow &&
    current.hidden.join("\n") === next.hidden.join("\n") &&
    current.order.join("\n") === next.order.join("\n")
  ) {
    updateLine();
    return;
  }
  fit.value = next;
  updateLine();
};

/** Where the drop line sits: at the gap the dropped tab opens. */
const updateLine = () => {
  const area = areaRef.value;
  const at = props.insertAt ?? props.mergedInsertAt;
  if (at === null || at === undefined || !area) {
    line.value = null;
    return;
  }
  // The group the drop is into: the bar's own tabs, or its merged ones (squeezed tabs take no drop).
  const intoMerged = props.insertAt === null || props.insertAt === undefined;
  const shown = [...area.querySelectorAll<HTMLElement>("[data-slot=tab]")].filter(
    (slot) => slot.dataset.squeezed === undefined && slot.style.display !== "none",
  );
  const tabs = shown.filter((slot) => (slot.dataset.merged !== undefined) === intoMerged);
  const scroll = area.scrollLeft || 0;
  const after = (slot: HTMLElement) =>
    slot.offsetLeft + slot.offsetWidth + TAB_DROP_GAP / 2 - scroll;
  if (!tabs.length) {
    const last = intoMerged ? shown[shown.length - 1] : undefined;
    line.value = last ? after(last) : 8;
    return;
  }
  if (at >= tabs.length) {
    line.value = after(tabs[tabs.length - 1]!);
    return;
  }
  line.value = tabs[at]!.offsetLeft + TAB_DROP_GAP / 2 - 1 - scroll;
};

const onTabsValueChange = (next: unknown) => {
  props.onValueChange?.(String(next));
};

const onDoubleClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null;
  if (target?.closest("[data-slot=tab], button, [role=tab], [role=menu]")) return;
  props.onEmptyDoubleClick?.();
};

const rootClass = computed(() => styles.root({ className: props.class }));

onMounted(() => {
  refit();
  const area = areaRef.value;
  if (!area) return;
  const view = ownerWindow(area);
  if (typeof view.ResizeObserver === "undefined") return;
  observer = new view.ResizeObserver(() => refit());
  observer.observe(area);
  // Widths measured in a fallback font are stale once the web fonts load.
  fonts = area.ownerDocument.fonts;
  onFonts = () => refit();
  fonts?.addEventListener?.("loadingdone", onFonts);
});

onUpdated(() => refit());

watch(
  () => [props.insertAt, props.mergedInsertAt] as const,
  () => updateLine(),
  { immediate: true, flush: "post" },
);

onBeforeUnmount(() => {
  observer?.disconnect();
  if (fonts && onFonts) fonts.removeEventListener?.("loadingdone", onFonts);
  releaseWindow?.clearTimeout(release);
});
</script>

<template>
  <div
    v-bind="{ ...attrs, class: undefined }"
    ref="rootRef"
    data-slot="tab-bar"
    :data-maximized="maximized ? '' : undefined"
    :data-density="density"
    :class="rootClass"
    @dblclick="onDoubleClick"
  >
    <div ref="areaRef" data-slot="tab-bar-tabs" :class="styles.area()">
      <Tabs :model-value="value" :class="styles.tabs()" @update:model-value="onTabsValueChange">
        <TabsList :aria-label="label" :class="styles.list()">
          <slot />
          <TabBarScope v-if="slots.merged" :state="mergedBar">
            <span
              aria-hidden="true"
              data-slot="tab-bar-divider"
              data-merged=""
              :class="styles.divider()"
            />
            <slot name="merged" />
          </TabBarScope>
          <template v-if="slots.squeezed">
            <span
              aria-hidden="true"
              data-slot="tab-bar-divider"
              data-squeezed=""
              :class="styles.divider()"
            />
            <slot name="squeezed" />
          </template>
        </TabsList>
      </Tabs>
      <span
        v-if="line !== null"
        aria-hidden="true"
        data-slot="tab-drop-line"
        :class="styles.dropLine()"
        :style="{ left: `${line}px` }"
      />
    </div>
    <DropdownMenu v-if="fit.overflow">
      <Tooltip>
        <TooltipTrigger as-child>
          <DropdownMenuTrigger as-child>
            <Button
              variant="ghost"
              size="md"
              :class="styles.overflow()"
              :aria-label="m.allTabsName({ count: allTabs.length, hiddenNew })"
              data-tab-overflow=""
            >
              <span v-if="compact" :class="styles.overflowCount()">{{ allTabs.length }}</span>
              <template v-else>{{ m.allTabs }}</template>
              <ChevronDown class="size-3.5" aria-hidden="true" />
              <Status
                v-if="hiddenNew"
                aria-hidden="true"
                variant="accent"
                size="sm"
                data-tab-overflow-dot=""
              />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{{ m.allTabsTooltip({ hiddenNew }) }}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" :class="styles.overflowMenu()">
        <DropdownMenuLabel>{{ m.allTabsHeading(ownTabs.length) }}</DropdownMenuLabel>
        <DropdownMenuRadioGroup :model-value="value" @update:model-value="onTabsValueChange">
          <template v-for="entry in menuEntries" :key="entry.key">
            <DropdownMenuSeparator v-if="entry.divider" data-tab-overflow-divider="" />
            <DropdownMenuRadioItem v-else :value="entry.item.value" :aria-label="itemAria(entry.item)">
              <span :class="styles.itemIcon()">
                <component :is="() => iconNode(entry.item.icon)" />
              </span>
              <span :class="styles.itemLabel()">{{ entry.item.label }}</span>
              <DropdownMenuItemCount v-if="entry.item.unread" aria-hidden="true" variant="accent">
                {{ entry.item.unread }}
              </DropdownMenuItemCount>
              <Status
                v-else-if="entry.item.unreadDot"
                aria-hidden="true"
                variant="accent"
                size="sm"
              />
            </DropdownMenuRadioItem>
          </template>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
    <Tooltip v-if="onNewTab">
      <TooltipTrigger as-child>
        <PanelAction :aria-label="m.newTab" @click="onNewTab?.()">
          <Plus />
        </PanelAction>
      </TooltipTrigger>
      <TooltipContent>{{ m.newTabTooltip }}</TooltipContent>
    </Tooltip>
    <Tooltip v-if="onToggleMaximize">
      <TooltipTrigger as-child>
        <PanelToggleAction
          :aria-label="maximized ? m.restore : m.maximize"
          :pressed="maximized"
          @click="onToggleMaximize?.()"
        >
          <Minimize2 v-if="maximized" />
          <Maximize2 v-else />
        </PanelToggleAction>
      </TooltipTrigger>
      <TooltipContent>{{ maximized ? m.restoreTooltip : m.maximizeTooltip }}</TooltipContent>
    </Tooltip>
  </div>
</template>
