import { onBeforeUnmount, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from "vue";

/**
 * What is visible while the on-screen keyboard is up: the visual viewport's
 * top and height, and the window's height under it, in whole px.
 */
export type SoftKeyboardViewport = {
  /** px from the layout viewport's top to the visible area's top. */
  top: number;
  /** px of the visible area, above the keyboard. */
  height: number;
  /** px of the layout viewport (`innerHeight`), which the keyboard doesn't shrink. */
  windowHeight: number;
};

/** The keyboard takes more than this; a browser's toolbars take less. */
const KEYBOARD_MIN_PX = 100;
type View = Window & typeof globalThis;

const NOT_TYPED = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

function resolveView(view?: MaybeRefOrGetter<Window | undefined>): View | undefined {
  return (toValue(view) ?? (typeof window === "undefined" ? undefined : window)) as
    | View
    | undefined;
}

function isTextEditable(element: Element | null, view: View) {
  if (!element) return false;
  if (element instanceof view.HTMLTextAreaElement) return true;
  if (element instanceof view.HTMLInputElement) return !NOT_TYPED.has(element.type);
  return element instanceof view.HTMLElement && element.isContentEditable;
}

/**
 * The visible area while the on-screen keyboard is up, `null` while it is
 * down, and always `null` while `active` is false and on the server. The
 * keyboard counts as up when something typed into has focus and the visual
 * viewport is more than 100px shorter than the window. It measures at most
 * once a frame, on the visual viewport's resize/scroll and on focus changes.
 */
export function useSoftKeyboard(
  active: Ref<boolean> | boolean,
  view?: MaybeRefOrGetter<Window | undefined>,
): Ref<SoftKeyboardViewport | null> {
  const keyboard = ref<SoftKeyboardViewport | null>(null);
  const isActive = typeof active === "boolean" ? ref(active) : active;
  let frame = 0;
  let attachedWindow: View | undefined;
  let viewport: VisualViewport | null = null;

  const update = (target: View) => {
    const windowHeight = target.innerHeight;
    const height = viewport?.height ?? windowHeight;
    const up =
      windowHeight - height > KEYBOARD_MIN_PX &&
      isTextEditable(target.document.activeElement, target);
    const next = up
      ? {
          top: Math.round(Math.max(viewport?.offsetTop ?? 0, 0)),
          height: Math.round(height),
          windowHeight: Math.round(windowHeight),
        }
      : null;
    const previous = keyboard.value;
    if (
      previous &&
      next &&
      previous.top === next.top &&
      previous.height === next.height &&
      previous.windowHeight === next.windowHeight
    ) {
      return;
    }
    keyboard.value = next;
  };

  const schedule = (target: View) => {
    if (frame || !attachedWindow) return;
    frame = target.requestAnimationFrame(() => {
      frame = 0;
      if (attachedWindow) update(attachedWindow);
    });
  };

  const attach = (target: View) => {
    attachedWindow = target;
    viewport = target.visualViewport ?? null;
    if (!viewport) return;
    const onViewport = () => schedule(target);
    viewport.addEventListener("resize", onViewport);
    viewport.addEventListener("scroll", onViewport, { passive: true });
    const doc = target.document;
    doc.addEventListener("focusin", onViewport);
    doc.addEventListener("focusout", onViewport);
    viewportCleanup = () => {
      viewport?.removeEventListener("resize", onViewport);
      viewport?.removeEventListener("scroll", onViewport);
      doc.removeEventListener("focusin", onViewport);
      doc.removeEventListener("focusout", onViewport);
    };
    schedule(target);
  };

  let viewportCleanup = () => {};
  const detach = () => {
    const target = attachedWindow;
    viewportCleanup();
    viewportCleanup = () => {};
    if (target && frame) target.cancelAnimationFrame(frame);
    frame = 0;
    attachedWindow = undefined;
    viewport = null;
    keyboard.value = null;
  };

  watch(
    [isActive, () => resolveView(view)],
    ([on, target]) => {
      detach();
      if (on && target) attach(target);
    },
    { immediate: true },
  );
  onBeforeUnmount(detach);

  return keyboard;
}
