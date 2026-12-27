import { inject, provide, type InjectionKey, type ShallowRef } from "vue";

/**
 * The element a menu's pinned footer is drawn into: `null` inside a menu's
 * content before it has mounted, `undefined` outside one (a static popup),
 * where the footer is drawn in place.
 */
const PinnedFooterHostKey: InjectionKey<ShallowRef<HTMLElement | null>> =
  Symbol("RaftPinnedFooterHost");

export function providePinnedFooterHost(host: ShallowRef<HTMLElement | null>) {
  provide(PinnedFooterHostKey, host);
}

export function usePinnedFooterHost() {
  return inject(PinnedFooterHostKey, undefined);
}
