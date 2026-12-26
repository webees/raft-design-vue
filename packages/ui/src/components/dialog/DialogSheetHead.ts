import { Comment, defineComponent, Fragment, h, Text, type VNode } from "vue";

import { isProduction } from "../../lib/env";
import { PopupSheetReset } from "../../lib/popup-boundary";
import { VNodeList } from "../../lib/vnode-list";

const isComponent = (node: VNode, name: string) => {
  const type = node.type as { name?: string; __name?: string } | undefined;
  return type?.name === name || type?.__name === name;
};

export const DialogSheetHead = defineComponent({
  name: "RaftDialogSheetHead",
  setup(_, { slots }) {
    let warned = false;
    return () => {
      const children = (slots.default?.() ?? []).flatMap((node) =>
        node.type === Fragment && Array.isArray(node.children)
          ? (node.children as VNode[])
          : [node],
      );
      const meaningful = children.filter((node) => node.type !== Comment && node.type !== Text);
      const backs = meaningful.filter((node) => isComponent(node, "RaftDialogSheetBack"));
      const closes = meaningful.filter((node) => isComponent(node, "RaftDialogClose"));
      const leading = backs.length ? backs : closes;
      const rest = meaningful.filter((node) => !leading.includes(node));
      if (!isProduction() && !warned && leading.length === 0) {
        warned = true;
        console.warn(
          "raft-ui: a DialogHeader drawn as a phone sheet has no DialogClose (or DialogSheetBack) as a direct child, so the sheet has no × at the start of its head. Put DialogClose directly in DialogHeader, not inside a Tooltip, a Fragment or a component of your own.",
        );
      }
      return h(PopupSheetReset, null, {
        default: () => [h(VNodeList, { nodes: leading }), h(VNodeList, { nodes: rest })],
      });
    };
  },
});
