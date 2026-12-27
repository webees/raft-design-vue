import {
  cloneVNode,
  defineComponent,
  Fragment,
  h,
  isVNode,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  watch,
  type PropType,
  type VNode,
  type VNodeChild,
} from "vue";

import PanelStackPage from "./PanelStackPage.vue";
import { omitAttrs } from "../../lib/attrs";
import { callHandlers } from "../../lib/call-handlers";
import { isProduction } from "../../lib/env";
import { ownerDocument, ownerWindow } from "../../lib/owner-window";
import {
  commonDepth,
  focusHeading,
  OPENER,
  PAGE,
  pageKey,
  PENDING_POP_MS,
  prefersReducedMotion,
  sameStack,
  type PanelStackChangeDetails,
  type PanelStackChangeReason,
} from "./panel-stack";
import { PageSlotProvider, providePanelStack } from "./panel-stack-context";
import { PANEL_STACK_SLIDE_MS, panelStack } from "./panel-stack.recipe";

type Entry = { key: string; depth: number; value: string | undefined; vnode: VNode };
type Exiting = Entry & { exiting: true };

function collectPages(children: VNodeChild, pages = new Map<string | undefined, VNode>()) {
  if (Array.isArray(children)) {
    for (const child of children) collectPages(child as VNodeChild, pages);
    return pages;
  }
  if (!isVNode(children)) return pages;
  if (children.type === Fragment) collectPages(children.children as VNodeChild, pages);
  else if (children.type === PanelStackPage) {
    pages.set((children.props as { value?: string } | null)?.value, children);
  }
  return pages;
}

function focusRelation(event: FocusEvent, node: HTMLElement | null) {
  const target = event.target as Node | null;
  const element = target as Element | null;
  const related = event.relatedTarget as Node | null;
  const relatedElement = related as Element | null;
  return {
    inside: !!target && !!node?.contains(target),
    overlay: !!element?.closest?.("[data-raft-ui-overlay]"),
    relatedInside:
      !!related &&
      (!!node?.contains(related) || !!relatedElement?.closest?.("[data-raft-ui-overlay]")),
  };
}

export const PanelStack = defineComponent({
  name: "RaftPanelStack",
  inheritAttrs: false,
  props: {
    stack: { type: Array as PropType<readonly string[]>, required: true },
    onStackChange: {
      type: Function as PropType<(stack: string[], details: PanelStackChangeDetails) => void>,
      required: true,
    },
  },
  setup(props, { attrs, slots }) {
    const { root } = panelStack();
    const rootEl = ref<HTMLDivElement | null>(null);
    const exiting = ref<Exiting[]>([]);
    const previousStack = ref<readonly string[]>([...props.stack]);
    const shownStack = ref<readonly string[]>([...props.stack]);
    const animated = ref(false);
    const openers = new Map<number, HTMLElement>();
    let lastLive: Entry[] = [];
    let lastActivated: HTMLElement | null = null;
    let focusWithin = false;
    let focusDocument: Document | undefined;
    let pendingPop: { win: Window; id: number } | null = null;
    let exitTimer: { win: Window; id: number } | undefined;
    let missingNow = "";

    const clearPendingPop = () => {
      if (pendingPop) pendingPop.win.clearTimeout(pendingPop.id);
      pendingPop = null;
    };

    const pop = (reason: PanelStackChangeReason) => {
      if (props.stack.length === 0 || pendingPop) return;
      const win = ownerWindow(rootEl.value);
      pendingPop = { win, id: win.setTimeout(clearPendingPop, PENDING_POP_MS) };
      props.onStackChange(props.stack.slice(0, -1), { reason });
    };
    providePanelStack({ pop });

    const noteActivated = (event: Event) => {
      const target = event.target as HTMLElement | null;
      const opener = target?.closest?.(OPENER) as HTMLElement | null;
      if (opener) lastActivated = opener;
    };

    // The pages popped since the last change stay until their slide out ends.
    watch(
      () => [...props.stack],
      (next) => {
        const prev = previousStack.value;
        if (sameStack(prev, next)) return;
        const kept = commonDepth(prev, next);
        const nextKeys = new Set<string>(["root"]);
        next.forEach((value, index) => {
          nextKeys.add(pageKey(index + 1, value));
        });
        const leaving = lastLive
          .filter((entry) => entry.depth > kept && !nextKeys.has(entry.key))
          .map((entry) => ({ ...entry, exiting: true as const }));
        exiting.value = [
          ...exiting.value.filter(
            (entry) => !nextKeys.has(entry.key) && !leaving.some((l) => l.key === entry.key),
          ),
          ...leaving,
        ];
        previousStack.value = next;
      },
      { flush: "pre" },
    );

    watch(
      exiting,
      (list) => {
        if (exitTimer) {
          exitTimer.win.clearTimeout(exitTimer.id);
          exitTimer = undefined;
        }
        if (!list.length) return;
        if (prefersReducedMotion(rootEl.value)) {
          exiting.value = [];
          return;
        }
        const win = ownerWindow(rootEl.value);
        exitTimer = {
          win,
          id: win.setTimeout(() => {
            exiting.value = [];
            exitTimer = undefined;
          }, PANEL_STACK_SLIDE_MS + 100),
        };
      },
      { flush: "post" },
    );

    // Focus moves with the pages only when it was in the stack (or lost).
    watch(
      () => [...props.stack],
      (stack) => {
        const before = shownStack.value;
        shownStack.value = stack;
        const node = rootEl.value;
        if (!node || sameStack(before, stack)) return;
        clearPendingPop();
        const current = node.querySelector<HTMLElement>(`${PAGE}[data-current]`);
        if (!current) return;
        const kept = commonDepth(before, stack);
        for (const depth of openers.keys()) {
          if (depth > stack.length) openers.delete(depth);
        }
        const doc = ownerDocument(node);
        const active = doc.activeElement;
        const moveFocus = focusWithin || !active || active === doc.body || node.contains(active);
        if (stack.length > kept) {
          const opener = lastActivated;
          const openerDepth = opener?.closest(PAGE)?.getAttribute("data-depth");
          if (opener?.isConnected && node.contains(opener) && openerDepth === String(kept)) {
            openers.set(kept, opener);
          }
          for (const viewport of current.querySelectorAll<HTMLElement>(
            '[data-slot="panel-scroll-viewport"]',
          )) {
            viewport.scrollTop = 0;
          }
          if (moveFocus) focusHeading(current);
          return;
        }
        const opener = openers.get(stack.length);
        openers.delete(stack.length);
        if (!moveFocus) return;
        if (opener?.isConnected && current.contains(opener)) {
          opener.focus({ preventScroll: true });
          if (doc.activeElement === opener) return;
        }
        focusHeading(current);
      },
      { flush: "post" },
    );

    watch(
      () => props.stack.length,
      (len) => {
        if (isProduction() || len <= 2) return;
        console.warn(
          `raft-ui: a PanelStack shows ${len} pages over its root. Keep it to 2, a section and one item in it (panel-stack.md, Rules).`,
        );
      },
      { immediate: true },
    );

    const warnMissing = () => {
      if (isProduction() || !missingNow) return;
      console.warn(
        `raft-ui: a PanelStack's stack names ${missingNow}, and no PanelStackPage child has that value. Pass each page as a direct child of PanelStack (or in a fragment), not inside a component of your own.`,
      );
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.keyCode === 229 ||
        props.stack.length === 0 ||
        !(event.currentTarget as HTMLElement).contains(event.target as Node)
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      pop("escape");
    };

    const handleFocusIn = (event: FocusEvent) => {
      const { inside, overlay } = focusRelation(event, rootEl.value);
      // React's synthetic focus events follow portals; Vue DOM events do not.
      // Treat a portalled overlay reached from the stack as part of its tree.
      if (inside || (overlay && focusWithin)) {
        focusWithin = true;
        callHandlers(attrs.onFocus, event);
        return;
      }
      focusWithin = false;
    };

    const handleFocusOut = (event: FocusEvent) => {
      const { inside, overlay, relatedInside } = focusRelation(event, rootEl.value);
      if (!inside && !(overlay && focusWithin)) return;
      focusWithin = relatedInside;
      callHandlers(attrs.onBlur, event);
    };

    const handleTransitionEnd = (event: TransitionEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.propertyName !== "translate" || !target?.matches?.(`${PAGE}[data-exiting]`)) return;
      const key = target.getAttribute("data-key");
      if (key) exiting.value = exiting.value.filter((entry) => entry.key !== key);
    };

    onMounted(() => {
      const node = rootEl.value;
      if (node) {
        node.addEventListener("focusin", noteActivated, true);
        node.addEventListener("click", noteActivated, true);
        focusDocument = ownerDocument(node);
        focusDocument.addEventListener("focusin", handleFocusIn, true);
        focusDocument.addEventListener("focusout", handleFocusOut, true);
      }
      animated.value = true;
      warnMissing();
    });
    onUpdated(warnMissing);
    onBeforeUnmount(() => {
      clearPendingPop();
      if (exitTimer) {
        exitTimer.win.clearTimeout(exitTimer.id);
        exitTimer = undefined;
      }
      const node = rootEl.value;
      node?.removeEventListener("focusin", noteActivated, true);
      node?.removeEventListener("click", noteActivated, true);
      focusDocument?.removeEventListener("focusin", handleFocusIn, true);
      focusDocument?.removeEventListener("focusout", handleFocusOut, true);
      focusDocument = undefined;
    });

    return () => {
      const pages = collectPages(slots.default?.() ?? []);
      const live: Entry[] = [];
      const rootVNode = pages.get(undefined);
      if (rootVNode) live.push({ key: "root", depth: 0, value: undefined, vnode: rootVNode });
      props.stack.forEach((value, index) => {
        const vnode = pages.get(value);
        if (vnode) live.push({ key: pageKey(index + 1, value), depth: index + 1, value, vnode });
      });
      lastLive = live;
      missingNow = props.stack.filter((value) => !pages.has(value)).join(", ");
      const liveKeys = new Set(live.map((entry) => entry.key));
      const topKey = live.at(-1)?.key;
      const entries = [
        ...live.map((entry) => ({ ...entry, exiting: false as const })),
        ...exiting.value.filter((entry) => !liveKeys.has(entry.key)),
      ].sort((a, b) => a.depth - b.depth || Number(b.exiting) - Number(a.exiting));

      const attrClass = attrs.class;
      const restAttrs = omitAttrs(attrs, "class", "onFocus", "onBlur");
      return h(
        "div",
        mergeProps(restAttrs, {
          ref: rootEl,
          "data-slot": "panel-stack",
          class: root({ className: attrClass as string | undefined }),
          onKeydown: handleKeyDown,
          onTransitionend: handleTransitionEnd,
        }),
        entries.map((entry) =>
          h(
            PageSlotProvider,
            {
              key: entry.key,
              entryKey: entry.key,
              depth: entry.depth,
              current: !entry.exiting && entry.key === topKey,
              exiting: entry.exiting,
              enter: animated.value && entry.depth > 0,
            },
            { default: () => cloneVNode(entry.vnode, { key: entry.key }) },
          ),
        ),
      );
    };
  },
});
