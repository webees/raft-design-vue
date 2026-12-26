import { inject, provide, type InjectionKey, type Ref } from "vue";

export type TagFilterContextValue = {
  triggerRef: Ref<HTMLButtonElement | null>;
  refocusTrigger: () => void;
};

const tagFilterKey: InjectionKey<TagFilterContextValue> = Symbol("raft-tag-filter");

export function provideTagFilter(context: TagFilterContextValue) {
  provide(tagFilterKey, context);
}

export function useTagFilter() {
  return inject(tagFilterKey, null);
}
