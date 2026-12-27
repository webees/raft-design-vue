import {
  type Component,
  Fragment,
  type Slots,
  type VNode,
  type VNodeChild,
  defineComponent,
  h,
  isVNode,
  mergeProps,
} from "vue";

import ButtonContent from "./ButtonContent.vue";

function flattenNodes(nodes: VNodeChild[], result: VNode[] = []): VNode[] {
  for (const node of nodes) {
    if (!isVNode(node)) continue;
    if (node.type === Fragment) {
      if (Array.isArray(node.children)) {
        flattenNodes(node.children as VNodeChild[], result);
      }
      continue;
    }
    if (typeof node.type !== "symbol") result.push(node);
  }
  return result;
}

function nodeContent(node: VNode): VNodeChild {
  if (Array.isArray(node.children)) return node.children as VNodeChild;
  if (typeof node.children === "string" || typeof node.children === "number") {
    return node.children;
  }
  if (node.children && typeof node.children === "object") {
    return (node.children as Slots).default?.() ?? null;
  }
  return null;
}

function withContent(node: VNode, attrs: Record<string, unknown>, content: VNode): VNode {
  const props = mergeProps(node.props ?? {}, attrs);
  const slots =
    node.children && typeof node.children === "object" && !Array.isArray(node.children)
      ? (node.children as Slots)
      : undefined;
  const next =
    typeof node.type === "string"
      ? h(node.type, props, [content])
      : h(node.type as Component, props, {
          ...slots,
          default: () => [content],
        });
  next.key = node.key;
  next.ref = node.ref;
  next.scopeId = node.scopeId;
  next.appContext = node.appContext;
  next.dirs = node.dirs;
  return next;
}

export const ButtonAsChild = defineComponent({
  name: "RaftButtonAsChild",
  inheritAttrs: false,
  props: {
    loading: { type: Boolean, required: true },
    loadingLabel: { type: String, required: true },
    loadingClass: { type: String, required: true },
    contentClass: { type: String, required: true },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const root = flattenNodes(slots.default?.() ?? [])[0];
      if (!root) return null;
      const content = h(
        ButtonContent,
        {
          loading: props.loading,
          loadingLabel: props.loadingLabel,
          loadingClass: props.loadingClass,
          contentClass: props.contentClass,
        },
        { default: () => nodeContent(root) },
      );
      return withContent(root, attrs, content);
    };
  },
});
