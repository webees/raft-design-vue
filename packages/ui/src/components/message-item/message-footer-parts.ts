import { defineComponent, h, useAttrs, type PropType } from "vue";

import { createSlotPart } from "../../lib/slot-part";
import { badgeVariants, type BadgeAppearance, type BadgeVariant } from "../badge/badge.variants";
import { messageFooter } from "./message-footer.recipe";

function footerPart(
  name: string,
  tag: string,
  dataSlot: string,
  slot: "savedIndicator" | "readReceipt" | "badgeSeparator",
  rootProps: Record<string, string> = {},
) {
  return createSlotPart({
    name,
    tag,
    dataSlot,
    className: (className) => messageFooter()[slot]({ className }),
    rootProps: () => rootProps,
  });
}

export const MessageItemBadgeSeparator = footerPart(
  "RaftMessageItemBadgeSeparator",
  "span",
  "message-item-badge-separator",
  "badgeSeparator",
  { "aria-hidden": "true" },
);
export const MessageItemSavedIndicator = defineComponent({
  name: "RaftMessageItemSavedIndicator",
  inheritAttrs: false,
  props: {
    class: { type: String, default: undefined },
    iconOnly: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const attrs = useAttrs();
    return () =>
      h(
        "span",
        {
          ...attrs,
          "data-slot": (attrs["data-slot"] as string | undefined) ?? "message-item-saved-indicator",
          "data-icon-only":
            (attrs["data-icon-only"] as string | undefined) ?? (props.iconOnly ? "" : undefined),
          class: messageFooter({ iconOnly: props.iconOnly }).savedIndicator({
            className: props.class,
          }),
        },
        slots.default?.(),
      );
  },
});
export const MessageItemReadReceipt = footerPart(
  "RaftMessageItemReadReceipt",
  "span",
  "message-item-read-receipt",
  "readReceipt",
);

export const MessageItemBadge = defineComponent({
  name: "RaftMessageItemBadge",
  inheritAttrs: false,
  props: {
    class: { type: String, default: undefined },
    status: { type: String as PropType<"read" | "unread">, default: "read" },
  },
  setup(props, { slots }) {
    const attrs = useAttrs();
    return () => {
      const appearance =
        (attrs.appearance as BadgeAppearance | undefined) ??
        (attrs["data-appearance"] as BadgeAppearance | undefined) ??
        "soft";
      const variant =
        (attrs.variant as BadgeVariant | undefined) ??
        (attrs["data-variant"] as BadgeVariant | undefined) ??
        "muted";
      const { appearance: _appearance, variant: _variant, ...rest } = attrs;
      const classes = badgeVariants({ appearance, variant }).root({
        className: messageFooter({ badgeStatus: props.status }).badge({
          className: props.class,
        }),
      });
      return h(
        "span",
        {
          ...rest,
          "data-slot": (attrs["data-slot"] as string | undefined) ?? "message-item-badge",
          "data-appearance": (attrs["data-appearance"] as string | undefined) ?? appearance,
          "data-variant": (attrs["data-variant"] as string | undefined) ?? variant,
          class: classes,
        },
        slots.default?.(),
      );
    };
  },
});
