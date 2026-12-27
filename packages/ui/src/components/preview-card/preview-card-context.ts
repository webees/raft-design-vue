import { inject, provide, type InjectionKey, type Ref } from "vue";

const InItemBodyKey: InjectionKey<Ref<boolean>> = Symbol("raft-preview-card-in-item-body");

export function providePreviewCardInItemBody(value: Ref<boolean>) {
  provide(InItemBodyKey, value);
}

export function usePreviewCardInItemBody() {
  return inject(InItemBodyKey, null);
}
