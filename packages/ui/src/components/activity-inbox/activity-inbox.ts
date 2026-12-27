import type { HTMLAttributes } from "vue";

export type ActivityInboxPanelProps = InstanceType<
  typeof import("../panel/Panel.vue")["default"]
>["$props"] &
  HTMLAttributes;

export type ActivityInboxViewportProps = HTMLAttributes;

export type ActivityInboxLoadingMoreProps = HTMLAttributes;

export type ActivityInboxSidebarProps = InstanceType<
  typeof import("../sidebar/parts")["SidebarRoot"]
>["$props"] &
  HTMLAttributes;

export type ActivityInboxControlsProps = HTMLAttributes;
