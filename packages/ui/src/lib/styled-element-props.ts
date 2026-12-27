import type { HTMLAttributes, VNodeChild, VNodeRef } from "vue";

export type StyledElementProps = HTMLAttributes &
  Record<`data-${string}`, unknown> & {
    className?: string;
    children?: VNodeChild;
    ref?: VNodeRef;
  };
