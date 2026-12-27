import { Fragment, isVNode, h, type Component, type VNodeChild } from "vue";

/** Normalizes renderable values from component props or nested arrays for Vue templates. */
export function renderVNodeChild(node: unknown): VNodeChild {
  if (Array.isArray(node)) return h(Fragment, null, node.map(renderVNodeChild));
  if (node == null || typeof node === "boolean") return null;
  if (isVNode(node) || typeof node === "string" || typeof node === "number") return node;
  return h(node as Component);
}
