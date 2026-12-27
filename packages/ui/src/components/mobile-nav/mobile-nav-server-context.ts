import { inject, provide, type InjectionKey, type Ref } from "vue";

export interface MobileNavServerContextValue {
  open: Ref<boolean>;
  setOpen: (value: boolean) => void;
  openType: Ref<"touch" | "keyboard" | "mouse">;
  triggerRef: Ref<HTMLElement | null>;
}

const MOBILE_NAV_SERVER_KEY: InjectionKey<MobileNavServerContextValue> =
  Symbol("raft-mobile-nav-server");

export function provideMobileNavServer(value: MobileNavServerContextValue) {
  provide(MOBILE_NAV_SERVER_KEY, value);
}

export function useMobileNavServer(part?: string): MobileNavServerContextValue {
  const context = inject(MOBILE_NAV_SERVER_KEY, null);
  if (!context) {
    throw new Error(`${part ?? "MobileNavServer"} must be used inside MobileNavServerPopover`);
  }
  return context;
}
