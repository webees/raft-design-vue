export { NotificationCenter } from "./NotificationCenter";
export { default as NotificationCenterTrigger } from "./NotificationCenterTrigger.vue";
export { default as NotificationCenterPopup } from "./NotificationCenterPopup.vue";
export { default as NotificationCenterScroller } from "./NotificationCenterScroller.vue";
export { default as NotificationCenterItem } from "./NotificationCenterItem.vue";
export { default as NotificationCenterItemIcon } from "./NotificationCenterItemIcon.vue";
export { default as NotificationCenterActionButton } from "./NotificationCenterActionButton.vue";
export { default as NotificationCenterEmptyState } from "./NotificationCenterEmptyState.vue";

export {
  NotificationCenterCount,
  NotificationCenterHeader,
  NotificationCenterItemActions,
  NotificationCenterItemBody,
  NotificationCenterItemContent,
  NotificationCenterItemRow,
  NotificationCenterItemTitle,
  NotificationCenterList,
  NotificationCenterTitle,
} from "./notification-center-parts";

export { notificationCenter, type NotificationCenterVariants } from "./notification-center.recipe";
/** Props for the portal that hosts the notification center. */
export interface NotificationCenterPortalProps {
  container?: HTMLElement | null;
  to?: string | HTMLElement | null;
  disabled?: boolean;
  defer?: boolean;
  forceMount?: boolean;
}
