import { computed, inject, provide, useAttrs, type InjectionKey } from "vue";
import { cn } from "../../lib/cn";
import { messageCard } from "../message-embed/message-embed.variants";
import { popover } from "./popover.variants";
import type { PopoverSize } from "./popover.variants";

const POPOVER_SIZE_KEY: InjectionKey<{ size: () => PopoverSize }> = Symbol("raft-popover-size");

export function providePopoverSize(size: () => PopoverSize) {
  provide(POPOVER_SIZE_KEY, { size });
}

export function usePopoverSize() {
  return inject(POPOVER_SIZE_KEY, { size: () => "default" as PopoverSize });
}

/** Recipe lookup shared by `PopoverTitle` and `PopoverActions` (item cards reuse `messageCard`). */
export function usePopoverPart(part: "title" | "actions", extra?: string) {
  const attrs = useAttrs();
  const size = usePopoverSize();
  return computed(() =>
    (size.size() === "item" ? messageCard()[part] : popover()[part])({
      class: cn(extra, attrs.class as string | undefined),
    }),
  );
}
