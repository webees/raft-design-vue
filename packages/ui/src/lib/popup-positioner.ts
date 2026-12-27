import {
  useContentCollision,
  type ContentCollisionOptions,
  type PopupPositionerProps,
} from "./frame-insets";
import { usePopupAnchorDismiss } from "./popup-anchor-dismiss";

/** Collision insets, anchor-dismiss tracking and the element ref for a popup. */
export function usePopupPositioner(
  props: PopupPositionerProps,
  options?: ContentCollisionOptions,
  dismissMode: "close-on-hidden" | "close-on-gone" = "close-on-hidden",
) {
  const { bindings, ref: setCollision } = useContentCollision(props, options);
  const setDismiss = usePopupAnchorDismiss(() => props.anchor, dismissMode);
  const setPositioner = (value: unknown) => {
    setCollision(value as Parameters<typeof setCollision>[0]);
    setDismiss(value);
  };
  return { bindings, setPositioner };
}
