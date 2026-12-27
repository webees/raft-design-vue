import { expect, it } from "vitest";
import { Fragment, h, isVNode } from "vue";

import { renderVNodeChild } from "./render-vnode-child";

it("renders nested child arrays as one fragment tree", () => {
  const node = renderVNodeChild([h("span", "a"), [[h("span", "b")]], true, null]);
  expect(isVNode(node)).toBe(true);
  if (!isVNode(node)) return;
  expect(node.type).toBe(Fragment);
  expect(node.children).toHaveLength(4);
});

it("treats boolean renderables as empty", () => {
  expect(renderVNodeChild(true)).toBeNull();
  expect(renderVNodeChild(false)).toBeNull();
});
