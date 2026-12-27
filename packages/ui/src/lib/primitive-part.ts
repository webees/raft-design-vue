import type { Component } from "vue";

export interface PrimitivePartProps {
  as?: string | Component;
  asChild?: boolean;
  class?: string;
}

export function primitivePartAttrs(
  attrs: Record<string, unknown>,
  dataSlot: string,
  defaults: Record<string, unknown> = {},
): Record<string, unknown> {
  const { class: _class, ...rest } = attrs;
  return { ...defaults, "data-slot": dataSlot, ...rest };
}
