import { computed, inject, provide, ref, type ComputedRef, type InjectionKey, type Ref } from "vue";

export interface CodeBlockContextValue {
  wrap: ComputedRef<boolean>;
  setWrap: (wrap: boolean) => void;
  longLines: Ref<boolean>;
  setLongLines: (longLines: boolean) => void;
}

const CODE_BLOCK_CONTEXT: InjectionKey<CodeBlockContextValue> = Symbol("raft-code-block-context");

export function provideCodeBlockContext(props: {
  defaultWrap?: boolean;
  wrap?: boolean;
  onWrapChange?: (wrap: boolean) => void;
}): CodeBlockContextValue {
  const ownWrap = ref(props.defaultWrap ?? false);
  const wrap = computed(() => props.wrap ?? ownWrap.value);
  const longLines = ref(false);
  const context: CodeBlockContextValue = {
    wrap,
    longLines,
    setWrap(next) {
      if (props.wrap === undefined) ownWrap.value = next;
      props.onWrapChange?.(next);
    },
    setLongLines(next) {
      longLines.value = next;
    },
  };
  provide(CODE_BLOCK_CONTEXT, context);
  return context;
}

export const useCodeBlockContext = () => inject(CODE_BLOCK_CONTEXT, null);
