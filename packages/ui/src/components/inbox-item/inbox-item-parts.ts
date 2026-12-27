import { Primitive } from "reka-ui";
import {
  computed,
  defineComponent,
  h,
  inject,
  provide,
  shallowRef,
  useAttrs,
  type Component,
  type ComponentPublicInstance,
  type PropType,
  type VNode,
} from "vue";

import { callHandlers } from "../../lib/call-handlers";
import { isElement, isHTMLElement, ownerWindow } from "../../lib/owner-window";
import type { VariantProps } from "../../lib/tv";
import { inboxItemDensityKey, inboxItemHeadingKey, inboxItemLineKey } from "./inbox-item-context";
import { useInboxItemMarksRoom } from "./inbox-item-marks-room";
import { inboxItemRecipe } from "./inbox-item.recipe";

type SlotName = keyof ReturnType<typeof inboxItemRecipe>;
type InboxItemVariant = VariantProps<typeof inboxItemRecipe>;
type PartProps = {
  as?: string | Component;
  asChild?: boolean;
  class?: string;
} & Record<string, unknown>;

const slotClasses = (state: InboxItemVariant, slot: SlotName, className?: string) =>
  inboxItemRecipe(state)[slot]({ class: className || undefined });

interface PartOptions {
  density?: boolean;
  props?: Record<string, { type: unknown; default?: unknown }>;
  /** Extra attributes computed from props and the injected heading state. */
  attrs?: (props: PartProps, heading: { value: boolean }) => Record<string, unknown>;
  /** Variant inputs derived from props, e.g. `reveal`. */
  variant?: (props: PartProps) => InboxItemVariant;
  /** Publish whether we sit inside a compact heading. */
  provideHeading?: boolean;
  /** Consume the heading state published by an ancestor part. */
  consumeHeading?: boolean;
  /** Wrap default content in the compact line's floating spacer text. */
  lineText?: boolean;
  /** Publish the compact line layout to descendant body/message parts. */
  provideLine?: boolean;
  /** Measure the compact line's marks and write their room on the line. */
  measureMarks?: boolean;
  /** Forward clicks to the row trigger in a compact heading or on a hover target. */
  forwardClick?: "heading" | "always";
}

function openItemFrom(event: MouseEvent) {
  if (event.defaultPrevented) return;
  const current = event.currentTarget;
  if (!isElement(current)) return;
  const trigger = current
    .closest("[data-slot=inbox-item]")
    ?.querySelector<HTMLElement>("[data-slot=inbox-item-open]");
  if (!trigger) return;
  trigger.dispatchEvent(
    new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      detail: event.detail,
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
      view: ownerWindow(current),
    }),
  );
}

function part(
  name: string,
  tag: string,
  dataSlot: string,
  slot: SlotName,
  options: PartOptions = {},
) {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: {
      as: {
        type: [String, Object, Function] as PropType<string | Component>,
        default: tag,
      },
      asChild: { type: Boolean, default: false },
      class: { type: String, default: undefined },
      ...(options.props ?? {}),
    },
    setup(props: PartProps, { slots }) {
      const attrs = useAttrs();
      const density = options.density ? inject(inboxItemDensityKey, undefined) : undefined;
      const lineElement = shallowRef<HTMLElement | null>(null);
      if (options.provideLine) provide(inboxItemLineKey, true);
      const inLine = options.lineText ? inject(inboxItemLineKey, false) : false;
      if (options.measureMarks) useInboxItemMarksRoom(lineElement);
      const heading = options.provideHeading
        ? computed(() => density?.value === "compact")
        : options.consumeHeading
          ? inject(
              inboxItemHeadingKey,
              computed(() => false),
            )
          : undefined;
      if (heading && options.provideHeading) provide(inboxItemHeadingKey, heading);

      const rootClass = computed(() => {
        const className = [props.class, attrs.class as string | undefined]
          .filter(Boolean)
          .join(" ");
        return slotClasses(
          { density: density?.value, ...options.variant?.(props) },
          slot,
          className,
        );
      });

      return () => {
        const rest = { ...attrs };
        delete rest.class;
        const ownClick = rest.onClick;
        if (options.forwardClick) delete rest.onClick;
        const forward =
          options.forwardClick === "always" ||
          (options.forwardClick === "heading" && Boolean(heading?.value));
        let children: VNode[] | VNode | undefined = slots.default?.();
        if (options.lineText && inLine && children != null) {
          children = h(
            "span",
            {
              "data-slot": "inbox-item-line-text",
              class: slotClasses({}, "itemLineText"),
            },
            children,
          );
        }
        const asChild = Boolean(props.asChild);
        const target = asChild ? Primitive : (props.as ?? tag);
        const nodeProps = {
          ...(asChild ? { as: props.as ?? tag, asChild: true } : {}),
          ...options.attrs?.(props, heading ?? { value: false }),
          "data-slot": (attrs["data-slot"] as string | undefined) ?? dataSlot,
          ...rest,
          ...(forward
            ? {
                onClick: (event: MouseEvent) => {
                  callHandlers(ownClick, event);
                  openItemFrom(event);
                },
              }
            : {}),
          ...(options.measureMarks
            ? {
                ref: (value: Element | ComponentPublicInstance | null) => {
                  const element = isHTMLElement(value)
                    ? value
                    : isHTMLElement((value as ComponentPublicInstance | null)?.$el)
                      ? ((value as ComponentPublicInstance).$el as HTMLElement)
                      : null;
                  lineElement.value = element;
                },
              }
            : {}),
          class: rootClass.value,
        };
        return typeof target === "string"
          ? h(target, nodeProps, children)
          : h(target, nodeProps, { default: () => children });
      };
    },
  });
}

export const InboxItemActions = part(
  "RaftInboxItemActions",
  "div",
  "inbox-item-actions",
  "itemActions",
  {
    density: true,
    props: { reveal: { type: String as PropType<"hover" | undefined>, default: undefined } },
    variant: (props) => ({ reveal: props.reveal === "hover" ? "hover" : undefined }),
    attrs: (props) => ({ "data-reveal": props.reveal }),
  },
);

export const InboxItemBody = part("RaftInboxItemBody", "p", "inbox-item-body", "itemBody", {
  density: true,
  lineText: true,
});

export const InboxItemContent = part(
  "RaftInboxItemContent",
  "div",
  "inbox-item-content",
  "itemContent",
  { density: true },
);

export const InboxItemContext = part(
  "RaftInboxItemContext",
  "div",
  "inbox-item-context",
  "itemContext",
);

export const InboxItemHeading = part(
  "RaftInboxItemHeading",
  "div",
  "inbox-item-heading",
  "itemHeading",
  { density: true, provideHeading: true },
);

export const InboxItemLeading = part(
  "RaftInboxItemLeading",
  "div",
  "inbox-item-leading",
  "itemLeading",
);

export const InboxItemMarks = part("RaftInboxItemMarks", "div", "inbox-item-marks", "itemMarks");

export const InboxItemMessage = part(
  "RaftInboxItemMessage",
  "p",
  "inbox-item-message",
  "itemMessage",
  { density: true, lineText: true },
);

export const InboxItemMetadata = part(
  "RaftInboxItemMetadata",
  "div",
  "inbox-item-metadata",
  "itemMetadata",
);

export const InboxItemLocation = part(
  "RaftInboxItemLocation",
  "span",
  "inbox-item-location",
  "itemLocation",
);

export const InboxItemSelection = part(
  "RaftInboxItemSelection",
  "div",
  "inbox-item-selection",
  "itemSelection",
);

export const InboxItemSender = part(
  "RaftInboxItemSender",
  "span",
  "inbox-item-sender",
  "itemSender",
);

export const InboxItemSubtitle = part(
  "RaftInboxItemSubtitle",
  "div",
  "inbox-item-subtitle",
  "itemSubtitle",
);

export const InboxItemTimestamp = part(
  "RaftInboxItemTimestamp",
  "span",
  "inbox-item-timestamp",
  "itemTimestamp",
  {
    density: true,
    consumeHeading: true,
    props: { reveal: { type: String as PropType<"hover" | undefined>, default: undefined } },
    variant: (props) => ({ reveal: props.reveal === "hover" ? "hover" : undefined }),
    attrs: (_props, heading) => ({ "data-inbox-item-time": heading.value ? "" : undefined }),
    forwardClick: "heading",
  },
);

export const InboxItemTitle = part("RaftInboxItemTitle", "div", "inbox-item-title", "itemTitle", {
  density: true,
});

export const InboxItemTrailing = part(
  "RaftInboxItemTrailing",
  "div",
  "inbox-item-trailing",
  "itemTrailing",
  { density: true },
);

export const InboxItemHoverTarget = part(
  "RaftInboxItemHoverTarget",
  "span",
  "inbox-item-hover-target",
  "itemHoverTarget",
  { forwardClick: "always" },
);

export const InboxItemLine = part("RaftInboxItemLine", "div", "inbox-item-line", "itemLine", {
  provideLine: true,
  measureMarks: true,
});
