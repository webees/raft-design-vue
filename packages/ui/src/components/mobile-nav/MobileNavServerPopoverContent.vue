<script setup lang="ts">
import { normalizeStyle, type ComponentPublicInstance, type StyleValue } from "vue";
import { PopoverContent, PopoverPortal } from "reka-ui";

import ScrollArea from "../scroll-area/ScrollArea.vue";
import { mobileNavServer } from "./mobile-nav-server.recipe";
import { useMobileNavServer } from "./mobile-nav-server-context";
import { elementOf, useContentCollision, type PopupPositionerProps } from "../../lib/frame-insets";
import { isHTMLElement, ownerWindow } from "../../lib/owner-window";

defineOptions({ name: "RaftMobileNavServerPopoverContent", inheritAttrs: false });

const props = withDefaults(
  defineProps<
    Pick<
      PopupPositionerProps,
      "side" | "align" | "sideOffset" | "collisionPadding" | "collisionBoundary"
    > & {
      anchor?: HTMLElement;
      keepOneRow?: boolean;
      initialFocus?: (
        openType: "touch" | "keyboard" | "mouse",
      ) => HTMLElement | true | false | null | undefined;
      class?: string;
    }
  >(),
  {
    side: "top",
    align: "center",
    sideOffset: 8,
    collisionPadding: undefined,
    collisionBoundary: undefined,
    keepOneRow: true,
  },
);

const emit = defineEmits<{
  (event: "escapeKeyDown", value: KeyboardEvent): void;
  (event: "pointerDownOutside", value: Event): void;
  (event: "focusOutside", value: Event): void;
  (event: "interactOutside", value: Event): void;
}>();

const attrs = useAttrs();
const context = useMobileNavServer("MobileNavServerPopoverContent");
const contentRef = ref<HTMLElement | null>(null);
const portalTarget = computed(() => attrs.to as string | HTMLElement | undefined);
const { bindings, ref: setPositioner } = useContentCollision(props, {
  container: () => portalTarget.value,
  defaultPadding: 8,
  anchor: () => tabBarAnchor.value,
});
const setContentRef = (value: Element | ComponentPublicInstance | null) => {
  setPositioner(value);
  const root = elementOf(value);
  contentRef.value =
    root && isHTMLElement(root) && root.matches("[data-slot=mobile-nav-server-popover-content]")
      ? root
      : (root?.querySelector<HTMLElement>("[data-slot=mobile-nav-server-popover-content]") ?? null);
  nextTick(syncKeepOneRow);
};

const tabBarAnchor = computed<HTMLElement | undefined>(() => {
  if (props.anchor) return props.anchor;
  const trigger = context.triggerRef.value;
  return (
    (trigger?.closest("[data-slot=mobile-nav-root]") as HTMLElement | null) ?? trigger ?? undefined
  );
});

const contentClass = computed(() => mobileNavServer().content({ class: props.class }));
const scrollClass = mobileNavServer().scroll();
const popupStyle = computed(() =>
  normalizeStyle([
    {
      "--available-height": "var(--reka-popper-available-height)",
      "--available-width": "var(--reka-popper-available-width)",
      "--anchor-width": "var(--reka-popper-anchor-width)",
    },
    attrs.style as StyleValue,
  ]),
);

const LIST_SLOT = "mobile-nav-server-popover-list";
const GUTTERS_SLOT = "scroll-area-gutters";

function blockFrame(element: HTMLElement) {
  const style = ownerWindow(element).getComputedStyle(element);
  return (
    parseFloat(style.paddingTop) +
    parseFloat(style.paddingBottom) +
    parseFloat(style.borderTopWidth) +
    parseFloat(style.borderBottomWidth)
  );
}

function measureOneRowFloor(area: HTMLElement) {
  const popup = area.parentElement;
  const view = ownerWindow(area);
  const measure = () => {
    if (!popup) return;
    let floor = blockFrame(popup) + blockFrame(area);
    for (const child of area.children) {
      if (!isHTMLElement(child) || child.dataset.slot === GUTTERS_SLOT) continue;
      const style = view.getComputedStyle(child);
      if (style.display === "none" || style.position === "absolute" || style.position === "fixed")
        continue;
      floor += parseFloat(style.marginTop) + parseFloat(style.marginBottom);
      floor +=
        child.dataset.slot === LIST_SLOT
          ? parseFloat(style.minHeight) || 0
          : child.getBoundingClientRect().height;
    }
    popup.style.setProperty("--mobile-nav-server-popover-floor", `${floor}px`);
  };
  const resize =
    typeof view.ResizeObserver === "undefined" ? null : new view.ResizeObserver(measure);
  const remeasure = () => {
    resize?.disconnect();
    for (const child of area.children) {
      if (isHTMLElement(child) && child.dataset.slot !== LIST_SLOT) resize?.observe(child);
    }
    measure();
  };
  const mutation =
    typeof view.MutationObserver === "undefined" ? null : new view.MutationObserver(remeasure);
  mutation?.observe(area, { childList: true });
  remeasure();
  return () => {
    resize?.disconnect();
    mutation?.disconnect();
  };
}

let releaseKeepOneRow: (() => void) | undefined;

function findArea() {
  return contentRef.value?.querySelector<HTMLElement>("[data-slot=scroll-area]") ?? null;
}

function syncKeepOneRow() {
  releaseKeepOneRow?.();
  releaseKeepOneRow = undefined;
  if (!props.keepOneRow) return;
  const area = findArea();
  if (area) releaseKeepOneRow = measureOneRowFloor(area);
}

watch(
  () => props.keepOneRow,
  () => nextTick(syncKeepOneRow),
  { immediate: true },
);

onBeforeUnmount(() => releaseKeepOneRow?.());

const CURRENT_ROW = '[data-slot=mobile-nav-server-popover-list] [aria-current="true"]';
const CONTENT_SELECTOR = "[data-slot=mobile-nav-server-popover-content]";

function defaultInitialFocus(
  openType: "touch" | "keyboard" | "mouse",
  content: HTMLElement | null,
) {
  if (openType === "touch") return true;
  return content?.querySelector<HTMLElement>(CURRENT_ROW) ?? true;
}

function handleOpenAutoFocus(event: Event) {
  const eventTarget = isHTMLElement(event.target) ? event.target : null;
  const eventContent = eventTarget?.matches(CONTENT_SELECTOR)
    ? eventTarget
    : eventTarget?.querySelector<HTMLElement>(CONTENT_SELECTOR);
  const content = eventContent ?? contentRef.value;
  const next = props.initialFocus
    ? props.initialFocus(context.openType.value)
    : defaultInitialFocus(context.openType.value, content);
  event.preventDefault();
  if (next === false) return;
  const target = next === true || next == null ? content : next;
  target?.focus({ preventScroll: true });
}
</script>

<template>
  <PopoverPortal :to="portalTarget">
    <PopoverContent
      :ref="setContentRef"
      v-bind="{
        ...attrs,
        class: undefined,
        style: undefined,
        to: undefined,
        ...bindings,
      }"
      :reference="tabBarAnchor"
      :data-slot="
        (attrs['data-slot'] as string | undefined) ?? 'mobile-nav-server-popover-content'
      "
      :class="contentClass"
      :style="popupStyle"
      @escape-key-down="emit('escapeKeyDown', $event)"
      @pointer-down-outside="emit('pointerDownOutside', $event)"
      @focus-outside="emit('focusOutside', $event)"
      @interact-outside="emit('interactOutside', $event)"
      @open-auto-focus="handleOpenAutoFocus"
    >
      <ScrollArea :class="scrollClass">
        <slot />
      </ScrollArea>
    </PopoverContent>
  </PopoverPortal>
</template>
