import {
  nextTick,
  onBeforeUnmount,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from "vue";

import { toElement } from "../../lib/dom";
import { ownerWindow } from "../../lib/owner-window";
import { useOverflowEdges } from "../../lib/overflow-edges";

function revealActiveTab(row: HTMLElement) {
  const active = row.querySelector<HTMLElement>("[data-slot=tabs-tab][data-active]");
  if (!active || row.scrollWidth <= row.clientWidth) return;
  const inset = parseFloat(ownerWindow(row).getComputedStyle(row).paddingLeft) || 0;
  const left = active.offsetLeft - inset;
  const right = active.offsetLeft + active.offsetWidth + inset - row.clientWidth;
  if (left < row.scrollLeft) row.scrollLeft = left;
  else if (right > row.scrollLeft) row.scrollLeft = right;
}

export function useTabsRowOverflow(
  _listRef: Ref<unknown>,
  activeValue: Ref<unknown>,
  enabled: MaybeRefOrGetter<boolean> = true,
  wheel: MaybeRefOrGetter<boolean> = true,
) {
  const row = shallowRef<HTMLElement | null>(null);
  const attachElement = useOverflowEdges<HTMLElement>({
    enabled,
    wheel,
    onChange: revealActiveTab,
  });
  const attach = (value: unknown) => {
    const element = toElement(value);
    row.value = element;
    attachElement(element);
  };
  watch(
    activeValue,
    () => {
      if (!toValue(enabled)) return;
      nextTick(() => row.value && revealActiveTab(row.value));
    },
    { flush: "post" },
  );
  onBeforeUnmount(() => attach(null));
  return attach;
}
