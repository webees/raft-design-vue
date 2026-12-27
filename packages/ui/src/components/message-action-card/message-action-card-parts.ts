import { Info, Zap } from "lucide-vue-next";
import { defineComponent, h, mergeProps, type PropType, type VNodeChild } from "vue";

import { createSlotComponent } from "../../lib/create-slot-component";
import { recipePart as part } from "../../lib/slot-part";
import { messageCard } from "../message-embed/message-embed.variants";
import ScrollArea from "../scroll-area/ScrollArea.vue";
import { messageActionCard, messageActionCardContent } from "./message-action-card.recipes";

export const MessageActionCardHeader = part(
  "RaftMessageActionCardHeader",
  "div",
  "message-action-card-header",
  () => messageActionCard().header(),
);
export const MessageActionCardHeaderIcon = createSlotComponent({
  name: "RaftMessageActionCardHeaderIcon",
  tag: "span",
  dataSlot: "message-action-card-header-icon",
  as: false,
  classes: (className) => messageActionCard().headerIcon({ className }),
  fallback: () => h(Zap),
  rootProps: () => ({ "aria-hidden": "true" }),
});
export const MessageActionCardHeaderTitle = part(
  "RaftMessageActionCardHeaderTitle",
  "span",
  "message-action-card-header-title",
  () => messageActionCard().headerTitle(),
);
export const MessageActionCardHeaderDescription = part(
  "RaftMessageActionCardHeaderDescription",
  "span",
  "message-action-card-header-description",
  () => messageActionCard().headerDescription(),
  "MessageActionCardHeaderDescription",
);
export const MessageActionCardHeaderMeta = part(
  "RaftMessageActionCardHeaderMeta",
  "span",
  "message-action-card-header-meta",
  () => messageActionCard().headerMeta(),
);
export const MessageActionCardHeaderStatus = part(
  "RaftMessageActionCardHeaderStatus",
  "span",
  "message-action-card-header-status",
  () => messageActionCard().headerStatus(),
);
export { default as MessageActionCardProperties } from "./MessageActionCardProperties.vue";
export const MessageActionCardProperty = part(
  "RaftMessageActionCardProperty",
  "div",
  "message-action-card-property",
  () => messageActionCardContent().property(),
);
export const MessageActionCardPropertyLabel = part(
  "RaftMessageActionCardPropertyLabel",
  "dt",
  "message-action-card-property-label",
  () => messageActionCardContent().propertyLabel(),
);
export const MessageActionCardPropertyValue = part(
  "RaftMessageActionCardPropertyValue",
  "dd",
  "message-action-card-property-value",
  () => messageActionCardContent().propertyValue(),
);
export const MessageActionCardScope = part(
  "RaftMessageActionCardScope",
  "div",
  "message-action-card-scope",
  () => messageActionCardContent().scope(),
);
export const MessageActionCardScopeName = part(
  "RaftMessageActionCardScopeName",
  "div",
  "message-action-card-scope-name",
  () => messageActionCardContent().scopeName(),
);
export const MessageActionCardScopeDescription = part(
  "RaftMessageActionCardScopeDescription",
  "div",
  "message-action-card-scope-description",
  () => messageActionCardContent().scopeDescription(),
  "MessageActionCardScopeDescription",
);
export const MessageActionCardScopeList = part(
  "RaftMessageActionCardScopeList",
  "div",
  "message-action-card-scope-list",
  () => messageActionCardContent().scopeList(),
);
export const MessageActionCardScopeListLabel = part(
  "RaftMessageActionCardScopeListLabel",
  "div",
  "message-action-card-scope-list-label",
  () => messageActionCardContent().scopeListLabel(),
);
export const MessageActionCardHintLabel = part(
  "RaftMessageActionCardHintLabel",
  "div",
  "message-action-card-hint-label",
  () => messageActionCardContent().hintLabel(),
);
export const MessageActionCardHint = part(
  "RaftMessageActionCardHint",
  "div",
  "message-action-card-hint",
  () => messageActionCardContent().hint(),
  "MessageActionCardHint",
);
export const MessageActionCardNotice = defineComponent({
  name: "RaftMessageActionCardNotice",
  inheritAttrs: false,
  props: {
    class: { type: String, default: undefined },
    icon: { type: null as unknown as PropType<VNodeChild>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const styles = messageActionCardContent();
    return () => {
      const { "data-slot": slot, ...rest } = attrs;
      return h(
        "div",
        mergeProps(rest, {
          class: styles.notice({ className: props.class }),
          "data-slot": (slot as string | undefined) ?? "message-action-card-notice",
        }),
        [props.icon ?? h(Info, { "aria-hidden": "true" }), h("span", null, slots.default?.())],
      );
    };
  },
});
export const MessageActionCardCompletion = part(
  "RaftMessageActionCardCompletion",
  "div",
  "message-action-card-completion",
  () => messageActionCardContent().completion(),
);
export const MessageActionCardActions = createSlotComponent({
  name: "RaftMessageActionCardActions",
  tag: "div",
  dataSlot: "message-action-card-actions",
  as: false,
  classes: (className) =>
    messageCard().actionRow({
      class: messageActionCardContent().actions({ class: className }),
    }),
});
export const MessageActionCardActionsNote = part(
  "RaftMessageActionCardActionsNote",
  "div",
  "message-action-card-actions-note",
  () => messageActionCardContent().actionsNote(),
  "MessageActionCardActionsNote",
);
export const MessageActionCardScopeListViewport = createSlotComponent({
  name: "RaftMessageActionCardScopeListViewport",
  tag: ScrollArea,
  dataSlot: "message-action-card-scope-list-viewport",
  as: false,
  classes: (className) => messageActionCardContent().scopeListViewport({ className }),
  rootProps: () => ({
    overscroll: "contain",
    contentClass: messageActionCardContent().scopeListViewportContent(),
  }),
});
