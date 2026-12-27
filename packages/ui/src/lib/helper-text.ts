import { defineComponent, isVNode, type Component, type VNodeChild } from "vue";
import { isProduction, isTestEnvironment } from "./env";

export type HelperTextWhy = "consequence" | "audience" | "recovery";

export type HelperTextRegister = Record<never, never>;

export type HelperTextAbout = HelperTextRegister extends { about: infer A extends string }
  ? A
  : string;

export interface HelperTextMeta {
  why: HelperTextWhy;
  about: HelperTextAbout;
}

declare const helperTextBrand: unique symbol;

export type HelperText = Component &
  Readonly<HelperTextMeta> & {
    readonly [helperTextBrand]: true;
    readonly content: VNodeChild;
  };

export type HelperTextSlotProps<Props> = Omit<Props, "children"> & {
  children: HelperText;
};

const HELPER_TEXT = Symbol.for("raft-ui.helper-text");
const WHYS: ReadonlySet<string> = new Set<HelperTextWhy>(["consequence", "audience", "recovery"]);
const warned = new Set<string>();

const single = (value: unknown): unknown =>
  Array.isArray(value) && value.length === 1 ? value[0] : value;

function warnOnce(message: string) {
  if (isProduction() || warned.has(message)) return;
  warned.add(message);
  console.warn(message);
}

/**
 * Creates a branded helper value that can also render as a component in an
 * explanation slot (`<component :is="helperText(...)" />`).
 */
export function helperText(content: VNodeChild, meta: HelperTextMeta): HelperText {
  if (!isProduction()) {
    if (!WHYS.has(meta.why)) {
      const message = `raft-ui: helperText() got why="${String(meta.why)}". A helper sentence exists only for "consequence", "audience" or "recovery"; cut one that names none of them.`;
      if (isTestEnvironment()) throw new Error(message);
      warnOnce(message);
    }
    if (typeof meta.about !== "string" || meta.about.trim() === "") {
      warnOnce("raft-ui: helperText() needs `about`: the thing the sentence is about.");
    }
  }
  const component = defineComponent({
    name: "RaftHelperText",
    inheritAttrs: false,
    setup: () => () => helperTextContent(content),
  });
  return Object.freeze(
    Object.assign(component, {
      [HELPER_TEXT]: true,
      content,
      why: meta.why,
      about: meta.about,
    }),
  ) as unknown as HelperText;
}

export function isHelperText(value: unknown): value is HelperText {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as Record<symbol, unknown>)[HELPER_TEXT] === true
  );
}

export interface HelperTextSlotRender {
  children: VNodeChild;
  "data-why"?: HelperTextWhy;
  "data-about"?: string;
}

export function helperTextSlot(slot: string, value: unknown): HelperTextSlotRender {
  const item = single(value);
  const helper = isHelperText(item)
    ? item
    : isVNode(item) && isHelperText(item.type)
      ? item.type
      : undefined;
  if (helper) {
    return {
      children: helper.content,
      "data-why": helper.why,
      "data-about": helper.about,
    };
  }
  warnOnce(
    `raft-ui: ${slot} takes a HelperText as its children: helperText(content, { why, about }). A line that is not a consequence (consequence), who will see it (audience) or how to recover (recovery) is cut or goes in a data part. See https://raft-design.botiverse.build/content/writing/#helper-text`,
  );
  return { children: helperTextContent(item) };
}

/** Renders a slot's HelperText content while preserving ordinary text and nodes. */
export function helperTextContent(value: unknown): VNodeChild {
  if (Array.isArray(value)) {
    return value.map(helperTextContent) as VNodeChild;
  }
  const item = single(value);
  return isHelperText(item) ? item.content : (item as VNodeChild);
}

/** Attributes for an explanation slot. Pair it with `HelperTextContent`. */
export function helperTextAttrs(slot: string, value: unknown): Record<string, string | undefined> {
  const rendered = helperTextSlot(slot, single(value));
  return {
    "data-why": rendered["data-why"],
    "data-about": rendered["data-about"],
  };
}

/** Renderless component that removes the HelperText brand from slot children. */
export const HelperTextContent = defineComponent({
  name: "RaftHelperTextContent",
  inheritAttrs: false,
  props: { value: { type: null, default: undefined } },
  setup:
    (props, { slots }) =>
    () =>
      helperTextContent(props.value === undefined ? slots.default?.() : props.value),
});
