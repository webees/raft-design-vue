<script setup lang="ts">
import { KeyRound, X } from "lucide-vue-next";
import { isVNode, type Component, type VNodeChild } from "vue";

import { TOUCH_DRAG_HOLD_MS, TOUCH_DRAG_TOLERANCE_PX } from "../../lib/drag-constants";
import { useLocated } from "../../lib/located";
import { Badge } from "../badge/index";
import { ContextMenuContent } from "../context-menu/index";
import { SiteDomain } from "../site-domain/index";
import { Status } from "../status/index";
import { tabLabel, useTabBar } from "../tab-bar/tab-bar-context";
import { TabsLabel, TabsTab } from "../tabs/index";
import { tab } from "./tab.recipe";
import {
  DEFAULT_TAB_MESSAGES,
  splitTabReference,
  tabAccessibleName,
  type TabOwnProps,
} from "./tab-utils";
import TabMenuWrap from "./TabMenuWrap.vue";

defineOptions({ name: "RaftTab", inheritAttrs: false });

/** Reka's own long press opens while the finger is still down; a tab's opens on lift after the hold. */
const LONG_PRESS_OFF = 1e9;

const props = withDefaults(defineProps<TabOwnProps>(), {
  pinned: false,
  insecure: false,
  unreadDot: false,
  waitingSignIn: false,
  dragging: false,
  squeezed: false,
});

const attrs = useAttrs();
const slots = useSlots();

const m = computed(() => ({ ...DEFAULT_TAB_MESSAGES, ...props.messages }));
const name = computed(() =>
  tabAccessibleName(
    {
      title: props.title,
      prefix: props.prefix,
      pageTitle: props.pageTitle,
      source: props.source,
      pinned: props.pinned,
      unread: props.unread,
      unreadDot: props.unreadDot,
      waitingSignIn: props.waitingSignIn,
    },
    props.messages,
  ),
);
const label = computed(() =>
  tabLabel({
    title: props.title,
    prefix: props.prefix,
    source: props.source,
    pageTitle: props.pageTitle,
  }),
);

const slotRef = ref<HTMLSpanElement | null>(null);
const isLocated = useLocated(computed(() => props.located));

const bar = useTabBar();
const front = computed(() => !props.squeezed && bar.value?.value === props.value);
const compact = computed(() => bar.value?.density === "compact");
const merged = computed(() => !props.squeezed && !!bar.value?.merged);

watchEffect((onCleanup) => {
  const registry = bar.value?.registry;
  if (!registry) return;
  const key = props.value;
  const item = {
    value: key,
    label: label.value,
    icon: props.icon,
    unread: props.unread,
    unreadDot: props.unreadDot,
    merged: merged.value,
    squeezed: !!props.squeezed,
  };
  registry.set(key, item);
  onCleanup(() => {
    if (registry.get(key) === item) registry.delete(key);
  });
});

const titleOnly = computed(() => compact.value && !props.pinned);
const canClose = computed(() => !!props.onClose && !props.pinned && !props.squeezed);
const styles = computed(() =>
  tab({
    front: front.value,
    titleOnly: titleOnly.value,
    pinned: props.pinned,
    reserveClose: canClose.value && !titleOnly.value,
    hasPrefix: !!props.prefix,
    hasTitle: !!props.title,
  }),
);

const openContextMenuAt = (element: HTMLElement, x: number, y: number) => {
  const event = new MouseEvent("contextmenu", {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 2,
  }) as MouseEvent & { fromTab?: boolean };
  event.fromTab = true;
  element.dispatchEvent(event);
};

/** Opens the menu under the tab; from the keyboard its first item takes the highlight. */
const openMenu = (fromKeyboard: boolean) => {
  const element = slotRef.value;
  if (!element) return;
  const box = element.getBoundingClientRect();
  openContextMenuAt(element, box.left + 4, box.bottom - 2);
  if (!fromKeyboard) return;
  requestAnimationFrame(() => {
    const popup = element.ownerDocument.querySelector<HTMLElement>(
      "[data-slot=context-menu-content][data-open]",
    );
    popup?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  });
};

type TouchHold = {
  x: number;
  y: number;
  at: number;
  held: boolean;
  moved: boolean;
  timer: number;
};

/**
 * A touch on a tab: hold still 500ms, then move = a drag; hold 500ms and lift
 * without moving = the menu; move before 500ms = a scroll.
 */
const useTouchHold = (open: () => void) => {
  let hold: TouchHold | null = null;
  let lastTouch = 0;
  const clear = () => {
    if (hold) window.clearTimeout(hold.timer);
    hold = null;
  };
  const swallowContextMenu = (event: MouseEvent & { fromTab?: boolean }) => {
    if (event.fromTab) return;
    if (hold || Date.now() - lastTouch < 900) event.preventDefault();
  };
  onBeforeUnmount(clear);
  return {
    onTouchStart(event: TouchEvent) {
      lastTouch = Date.now();
      clear();
      if (event.touches.length !== 1) return;
      const touch = event.touches[0]!;
      const current: TouchHold = {
        x: touch.clientX,
        y: touch.clientY,
        at: Date.now(),
        held: false,
        moved: false,
        timer: 0,
      };
      current.timer = window.setTimeout(() => {
        if (hold === current) current.held = true;
      }, TOUCH_DRAG_HOLD_MS);
      hold = current;
    },
    onTouchMove(event: TouchEvent) {
      const current = hold;
      const touch = event.touches[0];
      if (!current || !touch) return;
      const far =
        Math.abs(touch.clientX - current.x) > TOUCH_DRAG_TOLERANCE_PX ||
        Math.abs(touch.clientY - current.y) > TOUCH_DRAG_TOLERANCE_PX;
      if (!far) return;
      // Before the hold: a scroll. After it: a drag, which the drag sensor takes. Either way, no menu.
      if (current.held) current.moved = true;
      else clear();
    },
    onTouchEnd(event: TouchEvent) {
      lastTouch = Date.now();
      const current = hold;
      clear();
      if (!current || current.moved) return;
      if (!current.held && Date.now() - current.at < TOUCH_DRAG_HOLD_MS) return;
      // No mouse events after this touch: the compatibility mousedown would
      // count as a press outside the menu just opened, and close it.
      if (event.cancelable) event.preventDefault();
      open();
    },
    onTouchCancel() {
      clear();
    },
    swallowContextMenu,
  };
};

const touch = useTouchHold(() => openMenu(false));

const hasMenu = () => Boolean(slots.menu) || props.menu !== undefined;

const onKeyDown = (event: KeyboardEvent) => {
  if ((event.key === "Delete" || event.key === "Backspace") && canClose.value) {
    event.preventDefault();
    props.onClose?.(props.value);
  }
  if (hasMenu() && (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10"))) {
    event.preventDefault();
    event.stopPropagation();
    openMenu(true);
  }
};

const onCloseClick = (event: MouseEvent) => {
  event.stopPropagation();
  props.onClose?.(props.value);
};

const finalFocus = () =>
  props.menuHandsFocus?.()
    ? false
    : (slotRef.value?.querySelector<HTMLElement>("[role=tab]") ?? true);

const tabElementProps = computed(() => {
  const elementProps: Record<string, string> = {};
  if (props.id !== undefined) elementProps.id = props.id;
  if (props.ariaControls !== undefined) elementProps["aria-controls"] = props.ariaControls;
  if (props.ariaDescribedBy !== undefined) elementProps["aria-describedby"] = props.ariaDescribedBy;
  return elementProps;
});

const split = computed(() =>
  props.prefix ? splitTabReference(props.prefix) : (["", ""] as [string, string]),
);
const place = computed(() => split.value[0]);
const number = computed(() => split.value[1]);

const slotStyle = computed(() => {
  const base = props.style;
  const transform = props.shift ? `translateX(${props.shift}px)` : undefined;
  if (typeof base === "string") return transform ? [base, { transform }] : base;
  return { ...(base ?? {}), transform: transform ?? base?.transform };
});
const slotClass = computed(() => styles.value.slot({ className: props.class }));

const stopPropagation = (event: Event) => event.stopPropagation();

const onTouchStart = (event: TouchEvent) => {
  props.onTouchStart?.(event);
  if (hasMenu()) touch.onTouchStart(event);
};
const onTouchMove = (event: TouchEvent) => {
  props.onTouchMove?.(event);
  if (hasMenu()) touch.onTouchMove(event);
};
const onTouchEnd = (event: TouchEvent) => {
  props.onTouchEnd?.(event);
  if (hasMenu()) touch.onTouchEnd(event);
};
const onTouchCancel = (event: TouchEvent) => {
  props.onTouchCancel?.(event);
  touch.onTouchCancel();
};
const onContextMenu = (event: MouseEvent) => {
  props.onContextMenu?.(event);
  if (hasMenu()) touch.swallowContextMenu(event as MouseEvent & { fromTab?: boolean });
};
const onMouseDown = (event: MouseEvent) => {
  props.onMouseDown?.(event);
  // A middle press would start the browser's autoscroll.
  if (event.button === 1 && canClose.value) event.preventDefault();
};
const onAuxClick = (event: MouseEvent) => {
  props.onAuxClick?.(event);
  if (event.button === 1 && canClose.value) {
    event.preventDefault();
    props.onClose?.(props.value);
  }
};

const renderNode = (node: unknown): VNodeChild => {
  if (node == null || node === false) return null;
  if (typeof node === "string" || typeof node === "number") return node;
  if (Array.isArray(node) || isVNode(node)) return node as VNodeChild;
  return h(node as Component);
};
</script>

<template>
  <TabMenuWrap :enabled="hasMenu()" :press-open-delay="LONG_PRESS_OFF">
    <span
      ref="slotRef"
      v-bind="{ ...attrs, class: undefined }"
      data-slot="tab"
      :data-tab-value="value"
      :data-source="source"
      :data-front="front ? '' : undefined"
      :data-pinned="pinned ? '' : undefined"
      :data-fit="pinned ? undefined : titleOnly ? 'title' : ''"
      :data-squeezed="squeezed ? '' : undefined"
      :data-merged="merged ? '' : undefined"
      :data-drag-origin="dragging ? '' : undefined"
      :style="slotStyle"
      :class="slotClass"
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
      @touchcancel="onTouchCancel"
      @contextmenu="onContextMenu"
      @mousedown="onMouseDown"
      @auxclick="onAuxClick"
    >
      <TabsTab
        v-bind="tabElementProps"
        :value="value"
        :title="name"
        :aria-label="name"
        :data-located="isLocated ? '' : undefined"
        :class="styles.button()"
        @keydown="onKeyDown"
      >
        <span v-if="!titleOnly" data-tab-icon="" :class="styles.icon()">
          <slot name="icon">
            <component :is="() => renderNode(icon)" />
          </slot>
        </span>
        <TabsLabel v-if="!pinned" :class="styles.label()">
          <template v-if="source === 'site'">
            <Badge
              v-if="insecure && !titleOnly"
              appearance="soft"
              variant="warning"
              :class="styles.notSecure()"
            >
              {{ m.notSecure }}
            </Badge>
            <span v-if="pageTitle" :class="styles.title()">{{ pageTitle }}</span>
            <SiteDomain v-else :host="title" :class="styles.title()" />
          </template>
          <span v-else :class="styles.reference()">
            <template v-if="prefix">
              <span v-if="place" data-tab-reference-place="" :class="styles.place()">
                {{ place }}
              </span>
              <span :class="styles.number()">{{ number }}</span>
            </template>
            <span v-if="title" :class="styles.title()">{{ title }}</span>
          </span>
        </TabsLabel>
        <KeyRound v-if="waitingSignIn" aria-hidden="true" :class="styles.signIn()" />
        <Badge
          v-if="unread && !pinned"
          aria-hidden="true"
          variant="accent"
          data-tab-count=""
          :class="styles.count()"
        >
          {{ unread }}
        </Badge>
        <Status
          v-else-if="unreadDot && !pinned"
          aria-hidden="true"
          variant="accent"
          size="sm"
          data-tab-dot=""
          :class="styles.dot()"
        />
      </TabsTab>
      <span v-if="canClose" :class="styles.actions()">
        <button
          type="button"
          tabindex="-1"
          :aria-label="m.close(name)"
          data-tab-close=""
          :class="styles.close()"
          @pointerdown="stopPropagation"
          @click="onCloseClick"
        >
          <X class="size-3.5" aria-hidden="true" />
        </button>
      </span>
    </span>
    <template #menu>
      <ContextMenuContent
        :aria-label="m.menu(name)"
        :class="styles.menu()"
        :final-focus="finalFocus"
      >
        <slot name="menu">
          <component :is="() => renderNode(menu)" />
        </slot>
      </ContextMenuContent>
    </template>
  </TabMenuWrap>
</template>
