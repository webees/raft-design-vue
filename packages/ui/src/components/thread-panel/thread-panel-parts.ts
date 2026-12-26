import { Primitive } from "reka-ui";
import { defineComponent, h, mergeProps } from "vue";

import { cn } from "../../lib/cn";
import { kebabCase } from "../../lib/slot-part";
import { threadPanel } from "./thread-panel.variants";

type PartName = Exclude<keyof ReturnType<typeof threadPanel>, "root" | "header" | "footer">;

const part = (name: string, slot: PartName, tag = "div", staticAttrs?: Record<string, string>) =>
  defineComponent({
    name: `RaftThreadPanel${name}`,
    inheritAttrs: false,
    props: {
      as: { type: String, default: tag },
      asChild: { type: Boolean, default: false },
      class: { type: String, default: undefined },
    },
    setup:
      (props, { attrs, slots }) =>
      () => {
        const { class: attrClass, ...rest } = attrs;
        return h(
          Primitive,
          mergeProps(staticAttrs ?? {}, rest, {
            as: props.as,
            asChild: props.asChild,
            "data-slot":
              (attrs["data-slot"] as string | undefined) ?? `thread-panel-${kebabCase(slot)}`,
            class: cn(threadPanel()[slot](), attrClass as string | undefined, props.class),
          }),
          { default: () => slots.default?.() },
        );
      },
  });

export const ThreadPanelContent = part("Content", "content");
export const ThreadPanelTitle = part("Title", "title", "h2");
export const ThreadPanelTitleMeta = part("TitleMeta", "titleMeta", "span");
export const ThreadPanelActions = part("Actions", "actions", "div", {
  "data-icon-inset": "",
});
export const ThreadPanelOriginalMessage = part("OriginalMessage", "originalMessage");
export const ThreadPanelReplySummary = part("ReplySummary", "replySummary");
export const ThreadPanelReplyCount = part("ReplyCount", "replyCount");
export const ThreadPanelSearch = part("Search", "search");
export const ThreadPanelSearchTrailing = part("SearchTrailing", "searchTrailing");
export const ThreadPanelSearchCount = part("SearchCount", "searchCount");
