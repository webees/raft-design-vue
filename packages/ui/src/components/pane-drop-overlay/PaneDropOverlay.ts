import { defineComponent, h, Teleport, type HTMLAttributes, type PropType } from "vue";

import { useOverlayPortalNodeRef } from "../../lib/portal-container";
import DropPlaceholder from "../drag/DropPlaceholder.vue";
import { paneDropOverlay } from "./pane-drop-overlay.recipe";

export type PaneDropZone = "top" | "bottom" | "left" | "right" | "center";

/** The share of a pane's width or height that counts as its edge. */
export const PANE_DROP_EDGE = 0.25;

/** The words each zone says. The defaults are English; pass your translations. */
export type PaneDropOverlayMessages = Record<PaneDropZone, string>;

export const DEFAULT_PANE_DROP_OVERLAY_MESSAGES: PaneDropOverlayMessages = {
  top: "Split up",
  bottom: "Split down",
  left: "Split left",
  right: "Split right",
  center: "Move to this pane",
};

export type PaneDropRect = { left: number; top: number; width: number; height: number };

type DataAttributes = {
  [key: `data-${string}`]: unknown;
};

export interface PaneDropOverlayProps extends HTMLAttributes, DataAttributes {
  rect: PaneDropRect;
  zone: PaneDropZone;
  label?: string;
  portal?: boolean;
  messages?: Partial<PaneDropOverlayMessages>;
}

/**
 * The zone of a pane a point is in: the nearest edge within 25% of the whole
 * pane (its tab bar included), else the middle.
 */
export function paneDropZone(rect: PaneDropRect, x: number, y: number): PaneDropZone {
  const fx = (x - rect.left) / rect.width;
  const fy = (y - rect.top) / rect.height;
  const distance = { left: fx, right: 1 - fx, top: fy, bottom: 1 - fy };
  const sides = Object.keys(distance) as (keyof typeof distance)[];
  const side = sides.reduce((a, b) => (distance[a] < distance[b] ? a : b));
  return distance[side] < PANE_DROP_EDGE ? side : "center";
}

/** The area a drop in `zone` gives the new pane: half the pane at an edge, the whole pane in the middle. */
export function paneDropArea(rect: PaneDropRect, zone: PaneDropZone): PaneDropRect {
  const halfWidth = rect.width / 2;
  const halfHeight = rect.height / 2;
  switch (zone) {
    case "left":
      return { ...rect, width: halfWidth };
    case "right":
      return { ...rect, left: rect.left + halfWidth, width: halfWidth };
    case "top":
      return { ...rect, height: halfHeight };
    case "bottom":
      return { ...rect, top: rect.top + halfHeight, height: halfHeight };
    default:
      return rect;
  }
}

/**
 * Where a dragged tab will land, as the area the new pane will take: an edge
 * shades that half of the pane, its tab bar included, and the middle shades
 * the whole pane, each with its words in a HUD chip.
 */
export const PaneDropOverlay = defineComponent({
  name: "RaftPaneDropOverlay",
  inheritAttrs: false,
  props: {
    rect: { type: Object as PropType<PaneDropRect>, required: true },
    zone: { type: String as PropType<PaneDropZone>, required: true },
    label: { type: String, default: undefined },
    portal: { type: Boolean, default: true },
    messages: { type: Object as PropType<Partial<PaneDropOverlayMessages>>, default: undefined },
  },
  setup(props, { attrs }) {
    const portalNode = useOverlayPortalNodeRef();
    return () => {
      const styles = paneDropOverlay({ portal: props.portal });
      const { class: attrClass, style, ...rest } = attrs;
      const words =
        props.label ?? { ...DEFAULT_PANE_DROP_OVERLAY_MESSAGES, ...props.messages }[props.zone];
      const area = paneDropArea(props.rect, props.zone);
      const node = h(
        "div",
        {
          ...rest,
          "aria-hidden": "true",
          "data-slot": "pane-drop-overlay",
          "data-zone": props.zone,
          class: styles.root({ className: attrClass as string | undefined }),
          style: [
            {
              left: `${area.left}px`,
              top: `${area.top}px`,
              width: `${area.width}px`,
              height: `${area.height}px`,
            },
            style,
          ],
        },
        [
          h(DropPlaceholder, { class: styles.place() }),
          h("div", { class: styles.words() }, [h("span", { class: styles.chip() }, words)]),
        ],
      );
      if (!props.portal) return node;
      if (!portalNode.value) return null;
      return h(Teleport, { to: portalNode.value }, [node]);
    };
  },
});
