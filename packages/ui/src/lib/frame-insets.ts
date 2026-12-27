import {
  computed,
  getCurrentInstance,
  onBeforeUnmount,
  ref,
  toValue,
  watch,
  type ComponentPublicInstance,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from "vue";

import {
  findPopupAnchor,
  resolvePopupAnchor,
  sheetPopupBoundary,
  usePopupSheet,
  visualViewportShift,
  type PopupAnchor,
} from "./popup-boundary";
import { isElement, ownerDocument, ownerWindow } from "./owner-window";
import { usePortalContainerRef } from "./portal-container";

/**
 * The parts of the screen a host shell keeps for itself: the window's own
 * controls on desktop, a foldable phone's system column. The shell publishes
 * them on its root element as `--raft-frame-inset-top`, `-start` and `-end`;
 * the web sets none, so they read 0.
 */
export interface FrameInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** The raw values of the three variables, as the root element computes them. */
export interface FrameInsetValues {
  top: string;
  start: string;
  end: string;
}

/** A positioner's collision padding: one number, or one per side. */
export type CollisionPadding =
  | number
  | { top?: number; right?: number; bottom?: number; left?: number };

/** A collision boundary as a rect in window coordinates, or the elements to clip to. */
export type CollisionBoundary =
  | "clipping-ancestors"
  | Element
  | Element[]
  | { x: number; y: number; width: number; height: number };

/** Where a popup is portaled, whose direction and insets apply. */
export type FrameInsetsContainer =
  | Element
  | ShadowRoot
  | string
  | { readonly current: Element | ShadowRoot | null | undefined }
  | null
  | undefined;

/** Measures a CSS length that isn't plain px, along the axis it reserves. */
export type MeasureFrameInset = (value: string, axis: "block" | "inline") => number;

export const NO_FRAME_INSETS: Readonly<FrameInsets> = Object.freeze({
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
});

/** Base UI's own collision padding, used where a component sets none. */
export const BASE_COLLISION_PADDING = 5;

/** The room a popover, a menu or a toast keeps from an inset. */
const POPUP_FRAME_GAP = 8;

const PX_LENGTH = /^-?(\d+\.?\d*|\.\d+)px$/;
const WCO_DIRECT_ENV = /^env\(\s*titlebar-area-(x|y|width|height)\s*(?:,\s*[^()]+\s*)?\)$/;
const WCO_END_INSET =
  /^max\(\s*0(?:px)?\s*,\s*calc\(\s*100vw\s*-\s*env\(\s*titlebar-area-x\s*(?:,\s*[^()]+\s*)?\)\s*-\s*env\(\s*titlebar-area-width\s*(?:,\s*(?:calc\([^()]+\)|[^()]+)\s*)?\)\s*\)\s*\)$/;

/**
 * Turns the variables' values into physical px insets. An unset value is 0, a
 * px value is read as written, and any other CSS length (a calc() is kept as
 * written in the computed value of an unregistered custom property) is
 * measured. In left to right -start is the left side and -end the right; in
 * right to left they swap.
 */
export function frameInsetsFrom(
  values: FrameInsetValues,
  rtl: boolean,
  measure: MeasureFrameInset,
): FrameInsets {
  const read = (raw: string, axis: "block" | "inline") => {
    const value = raw.trim();
    if (!value) return 0;
    const px = PX_LENGTH.test(value) ? Number.parseFloat(value) : measure(value, axis);
    return Number.isFinite(px) ? Math.max(0, px) : 0;
  };
  const top = read(values.top, "block");
  const start = read(values.start, "inline");
  const end = read(values.end, "inline");
  if (!top && !start && !end) return NO_FRAME_INSETS;
  return { top, right: rtl ? start : end, bottom: 0, left: rtl ? end : start };
}

function resolveContainer(container: FrameInsetsContainer): Element | ShadowRoot | null {
  if (typeof container === "string") return document.querySelector(container);
  if (container && typeof container !== "string" && "current" in container) {
    return container.current ?? null;
  }
  const node = container as Element | ShadowRoot | null | undefined;
  return node ?? null;
}

function contextElement(container: FrameInsetsContainer): Element {
  const node = resolveContainer(container);
  if (node && node.nodeType === 1) return node as Element;
  if (node && "host" in node && node.host.nodeType === 1) return node.host;
  return document.body ?? document.documentElement;
}

/** The computed direction, inherited from the nearest ancestor that sets one. */
function directionOf(element: Element): "rtl" | "ltr" {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const direction = ownerWindow(node).getComputedStyle(node).direction;
    if (direction) return direction === "rtl" ? "rtl" : "ltr";
  }
  return "ltr";
}

interface WindowControlsOverlayLike extends EventTarget {
  readonly visible?: boolean;
  getTitlebarAreaRect?(): { x: number; y: number; width: number; height: number };
}

function windowControlsOverlayOf(view: Window | undefined): WindowControlsOverlayLike | undefined {
  if (!view) return undefined;
  return (view.navigator as Navigator & { windowControlsOverlay?: WindowControlsOverlayLike })
    .windowControlsOverlay;
}

function windowControlsOverlayKey(view: Window): string {
  const overlay = windowControlsOverlayOf(view);
  if (!overlay?.visible) return "";
  const rect = overlay.getTitlebarAreaRect?.();
  return rect ? `${rect.x},${rect.y},${rect.width},${rect.height}` : "1";
}

function resolveWindowControlsInsetPx(value: string, view: Window): number | null {
  const overlay = windowControlsOverlayOf(view);
  if (!overlay?.visible || typeof overlay.getTitlebarAreaRect !== "function") return null;
  const direct = WCO_DIRECT_ENV.exec(value);
  const rect = overlay.getTitlebarAreaRect();
  if (direct) return rect[direct[1] as "x" | "y" | "width" | "height"];
  if (WCO_END_INSET.test(value)) return Math.max(0, view.innerWidth - rect.x - rect.width);
  return null;
}

const probeByDoc = new WeakMap<Document, HTMLDivElement>();
const cacheByDoc = new WeakMap<Document, { key: string; insets: FrameInsets }>();

function measureForDocument(doc: Document, view: Window): MeasureFrameInset {
  return (value: string, axis: "block" | "inline") => {
    const overlay = resolveWindowControlsInsetPx(value, view);
    if (overlay !== null) return overlay;
    const host = doc.body ?? doc.documentElement;
    let probe = probeByDoc.get(doc);
    if (!probe) {
      probe = doc.createElement("div");
      probe.setAttribute("aria-hidden", "true");
      probe.setAttribute("data-raft-frame-inset-probe", "");
      probe.style.cssText =
        "position:fixed;top:0;left:0;width:0;height:0;contain:layout style paint;visibility:hidden;pointer-events:none";
      probeByDoc.set(doc, probe);
    }
    if (probe.parentNode !== host) host.append(probe);
    probe.style.width = "0";
    probe.style.height = "0";
    probe.style.setProperty(axis === "block" ? "height" : "width", value);
    const box = probe.getBoundingClientRect();
    probe.style.width = "0";
    probe.style.height = "0";
    return axis === "block" ? box.height : box.width;
  };
}

/**
 * Reads the frame insets once, as physical px. The direction is the one the
 * popup renders in: the computed `direction` of its portal container (the
 * body by default), so `dir="rtl"` on that container swaps -start and -end.
 */
export function readFrameInsets(container?: FrameInsetsContainer): FrameInsets {
  if (typeof document === "undefined") return NO_FRAME_INSETS;
  const context = contextElement(container);
  const doc = ownerDocument(context);
  const view = ownerWindow(context);
  const root = doc.documentElement;
  const style = view.getComputedStyle(root);
  const values = {
    top: style.getPropertyValue("--raft-frame-inset-top"),
    start: style.getPropertyValue("--raft-frame-inset-start"),
    end: style.getPropertyValue("--raft-frame-inset-end"),
  };
  if (!values.top.trim() && !values.start.trim() && !values.end.trim()) return NO_FRAME_INSETS;
  const rtl = directionOf(context) === "rtl";
  const key = `${values.top}\0${values.start}\0${values.end}\0${rtl ? 1 : 0}\0${style.fontSize}\0${root.clientWidth}\0${root.clientHeight}\0${view.innerWidth}\0${windowControlsOverlayKey(view)}`;
  const cached = cacheByDoc.get(doc);
  if (cached?.key === key) return cached.insets;
  const insets = frameInsetsFrom(values, rtl, measureForDocument(doc, view));
  cacheByDoc.set(doc, { key, insets });
  return insets;
}

/**
 * The collision padding with the insets added: on each side with an inset, at
 * least the inset plus `gap`; elsewhere `padding` as it is. With no inset the
 * padding comes back unchanged, so nothing moves on the web.
 */
export function frameCollisionPadding(
  padding: CollisionPadding,
  insets: FrameInsets,
  gap: number = POPUP_FRAME_GAP,
): CollisionPadding {
  if (!hasInset(insets)) return padding;
  const base = paddingSides(padding);
  const side = (key: keyof FrameInsets) =>
    insets[key] > 0 ? Math.max(base[key], insets[key] + gap) : base[key];
  return { top: side("top"), right: side("right"), bottom: side("bottom"), left: side("left") };
}

function paddingSides(padding: CollisionPadding): Required<Exclude<CollisionPadding, number>> {
  return typeof padding === "number"
    ? { top: padding, right: padding, bottom: padding, left: padding }
    : {
        top: padding.top ?? 0,
        right: padding.right ?? 0,
        bottom: padding.bottom ?? 0,
        left: padding.left ?? 0,
      };
}

function hasInset(insets: FrameInsets) {
  return insets.top !== 0 || insets.right !== 0 || insets.bottom !== 0 || insets.left !== 0;
}

/**
 * Whether a popup's portal container is the document's own: none, the body or
 * the root. A ref counts as a container of its own whatever it holds now: the
 * caller memoizes on the ref, so a first render's empty ref would pin a popup
 * to the body for good.
 */
function portalsToBody(container: FrameInsetsContainer): boolean {
  if (container && typeof container !== "string" && "current" in container) return false;
  const node = resolveContainer(container);
  const element = node && node.nodeType !== 1 && "host" in node ? node.host : node;
  if (element == null) return true;
  const doc = ownerDocument(element);
  return element === doc.body || element === doc.documentElement;
}

/**
 * Whether a popup's anchor reaches into the window's top band, measured each
 * time the positioner places the popup.
 */
export type ReachesFrameBand = (bandHeight: number) => boolean;

export function anchorReachesFrameBand(
  positioner: () => Element | null,
  anchor: () => PopupAnchor = () => undefined,
): ReachesFrameBand {
  return (bandHeight) => {
    if (bandHeight <= 0) return false;
    const target = resolvePopupAnchor(anchor()) ?? findPopupAnchor(positioner());
    return target ? target.getBoundingClientRect().top < bandHeight : false;
  };
}

/**
 * The window inset by the frame insets. The top inset is a band across the
 * window; the start and end insets are corners that count only while the
 * popup's anchor reaches into that band.
 */
export function frameCollisionBoundary(
  insets: FrameInsets,
  readInsets?: () => FrameInsets,
  doc?: Document,
  reachesBand?: ReachesFrameBand,
  padding: CollisionPadding = 0,
  gap = 0,
): CollisionBoundary {
  const root = () => (doc ?? document).documentElement;
  const view = () => (doc ? ownerWindow(doc) : undefined);
  const own = paddingSides(padding);
  const current = () => (readInsets ? readInsets() : insets);
  const corners = () => {
    const next = current();
    if (next.left === 0 && next.right === 0) return { left: 0, right: 0 };
    if (reachesBand && !reachesBand(next.top)) return { left: 0, right: 0 };
    const corner = (side: "left" | "right") =>
      next[side] > 0 ? Math.max(own[side], next[side] + gap) - own[side] : 0;
    return { left: corner("left"), right: corner("right") };
  };
  return {
    get x() {
      return corners().left + visualViewportShift(undefined, view()).x;
    },
    get y() {
      return current().top + visualViewportShift(undefined, view()).y;
    },
    get width() {
      const { left, right } = corners();
      return Math.max(0, root().clientWidth - left - right);
    },
    get height() {
      const next = current();
      return Math.max(0, root().clientHeight - next.top - next.bottom);
    },
  };
}

export interface FrameCollision {
  collisionPadding: CollisionPadding;
  collisionBoundary: CollisionBoundary | undefined;
}

/**
 * A body-portaled popup takes the frame as its boundary. Top and bottom inset
 * space is subtracted from its padding, while left and right padding stay its
 * own because corner insets belong to the boundary. A popup in another
 * container keeps the top band in its padding so clipping ancestors still
 * apply.
 */
export function frameCollision(
  padding: CollisionPadding,
  boundary: CollisionBoundary | undefined,
  insets: FrameInsets,
  gap: number = POPUP_FRAME_GAP,
  container?: FrameInsetsContainer,
  readInsets?: () => FrameInsets,
  reachesBand?: ReachesFrameBand,
): FrameCollision {
  if (!hasInset(insets)) return { collisionPadding: padding, collisionBoundary: boundary };
  if (boundary !== undefined || typeof document === "undefined" || !portalsToBody(container)) {
    const band = insets.top === 0 ? NO_FRAME_INSETS : { ...NO_FRAME_INSETS, top: insets.top };
    return {
      collisionPadding: frameCollisionPadding(padding, band, gap),
      collisionBoundary: boundary,
    };
  }
  const own = paddingSides(padding);
  const padded = paddingSides(frameCollisionPadding(padding, insets, gap));
  const side = (key: "top" | "bottom") => Math.max(0, padded[key] - insets[key]);
  return {
    collisionPadding: {
      top: side("top"),
      right: own.right,
      bottom: side("bottom"),
      left: own.left,
    },
    collisionBoundary: frameCollisionBoundary(
      insets,
      readInsets,
      ownerDocument(contextElement(container)),
      reachesBand,
      own,
      gap,
    ),
  };
}

function sameInsets(a: FrameInsets, b: FrameInsets): boolean {
  return a.top === b.top && a.right === b.right && a.bottom === b.bottom && a.left === b.left;
}

/**
 * Reads the insets and refreshes them when the container's window resizes or
 * Window Controls Overlay geometry changes.
 */
export function useFrameInsets(
  container?: MaybeRefOrGetter<FrameInsetsContainer>,
): Ref<FrameInsets> {
  const insets = ref(readFrameInsets(toValue(container)));
  if (typeof window === "undefined") return insets;
  let cleanup = () => {};
  const bind = () => {
    cleanup();
    const context = contextElement(toValue(container));
    const view = ownerWindow(context);
    const sync = () => {
      const next = readFrameInsets(toValue(container));
      if (!sameInsets(insets.value, next)) insets.value = next;
    };
    const overlay = windowControlsOverlayOf(view);
    view.addEventListener("resize", sync);
    overlay?.addEventListener?.("geometrychange", sync);
    cleanup = () => {
      view.removeEventListener("resize", sync);
      overlay?.removeEventListener?.("geometrychange", sync);
    };
  };
  bind();
  watch(() => toValue(container), bind);
  if (getCurrentInstance()) onBeforeUnmount(() => cleanup());
  return insets;
}

/**
 * A popup's collision padding and boundary (a tooltip, a popover, a menu, a
 * select or combobox list, a preview card): `defaultPadding` where there is no
 * inset, and `gap` inside each inset. A `collisionPadding` the caller passes
 * wins as it is; an explicit `collisionBoundary` replaces the sheet's. Call it
 * from a part inside the popup's portal, which mounts each time it opens.
 */
export interface PopupCollision {
  collisionPadding: ComputedRef<CollisionPadding>;
  collisionBoundary: ComputedRef<PopupCollisionBoundary | undefined>;
  /** Bind to the positioner, so a sheet's boundary can find the popup's anchor. */
  ref: PositionerRef;
}

/** A template ref on a positioner: an element, or a component wrapping one. */
type PositionerRef = (value: Element | ComponentPublicInstance | null) => void;

/** The boundary a positioner prop accepts; the frame and sheet rects are internal. */
type PopupCollisionBoundary = Element | Element[];

type PopupSide = "top" | "right" | "bottom" | "left";
type PopupAlign = "start" | "center" | "end";

/** Props shared by every popup positioner: where it goes and how it avoids the frame. */
export interface PopupPositionerProps {
  side?: PopupSide;
  sideOffset?: number;
  align?: PopupAlign;
  alignOffset?: number;
  avoidCollisions?: boolean;
  collisionPadding?: CollisionPadding;
  collisionBoundary?: PopupCollisionBoundary;
  container?: string | HTMLElement | null;
  anchor?: Element | null;
}

/** Reads the element a template ref points at, whether it is an element or a component. */
export function elementOf(value: Element | ComponentPublicInstance | null): Element | null {
  if (isElement(value)) return value;
  const element = (value as ComponentPublicInstance | null)?.$el;
  return isElement(element) ? element : null;
}

function usePopupCollision(
  collisionPadding: MaybeRefOrGetter<CollisionPadding | undefined> | undefined,
  collisionBoundary: MaybeRefOrGetter<PopupCollisionBoundary | undefined>,
  defaultPadding: MaybeRefOrGetter<CollisionPadding>,
  container?: MaybeRefOrGetter<FrameInsetsContainer>,
  gap: number = POPUP_FRAME_GAP,
  anchor?: MaybeRefOrGetter<PopupAnchor | undefined>,
): PopupCollision {
  const provided = usePortalContainerRef();
  const frameContainer = () => toValue(container) ?? provided.value ?? undefined;
  const insets = useFrameInsets(frameContainer);
  const sheet = usePopupSheet();
  const positioner = ref<Element | null>(null);
  const setPositioner = (value: Element | ComponentPublicInstance | null) => {
    positioner.value = elementOf(value);
  };

  const sheetBoundary = computed(() => {
    if (!sheet || toValue(collisionBoundary) !== undefined) return undefined;
    return sheetPopupBoundary(
      sheet,
      () => positioner.value,
      () => toValue(anchor),
    );
  });

  const collision = computed(() => {
    const explicit = toValue(collisionPadding);
    const boundary = (toValue(collisionBoundary) ?? sheetBoundary.value ?? undefined) as
      | CollisionBoundary
      | undefined;
    const reachesBand = anchorReachesFrameBand(
      () => positioner.value,
      () => toValue(anchor),
    );
    return explicit === undefined
      ? frameCollision(
          toValue(defaultPadding),
          boundary,
          insets.value,
          gap,
          frameContainer(),
          () => readFrameInsets(frameContainer()),
          reachesBand,
        )
      : { collisionPadding: explicit, collisionBoundary: boundary };
  });

  return {
    collisionPadding: computed(() => collision.value.collisionPadding),
    collisionBoundary: computed(
      () => collision.value.collisionBoundary as PopupCollisionBoundary | undefined,
    ),
    ref: setPositioner,
  };
}

/** The placement and collision values a positioner template spreads. */
export interface PopupBindings
  extends Pick<
    PopupPositionerProps,
    "side" | "sideOffset" | "align" | "alignOffset" | "avoidCollisions"
  > {
  collisionPadding: CollisionPadding;
  collisionBoundary: PopupCollisionBoundary | undefined;
}

/** Overrides for {@link useContentCollision}; everything defaults to the props. */
export interface ContentCollisionOptions {
  padding?: MaybeRefOrGetter<CollisionPadding | undefined>;
  container?: MaybeRefOrGetter<FrameInsetsContainer>;
  defaultPadding?: MaybeRefOrGetter<CollisionPadding>;
  gap?: number;
  anchor?: MaybeRefOrGetter<PopupAnchor>;
}

/**
 * `usePopupCollision` for a positioner whose collision props arrive as props:
 * the wiring lives here instead of in every content component. `bindings`
 * holds the placement and collision values a template spreads on the positioner.
 */
export const useContentCollision = (
  props: PopupPositionerProps,
  {
    padding = () => props.collisionPadding,
    container = () => props.container,
    defaultPadding = BASE_COLLISION_PADDING,
    gap,
    anchor = () => props.anchor,
  }: ContentCollisionOptions = {},
): PopupCollision & { bindings: ComputedRef<PopupBindings> } => {
  const collision = usePopupCollision(
    padding,
    () => props.collisionBoundary,
    defaultPadding,
    container,
    gap,
    anchor,
  );
  return {
    ...collision,
    bindings: computed(() => ({
      side: props.side,
      sideOffset: props.sideOffset,
      align: props.align,
      alignOffset: props.alignOffset,
      avoidCollisions: props.avoidCollisions,
      collisionPadding: collision.collisionPadding.value,
      collisionBoundary: collision.collisionBoundary.value,
    })),
  };
};
