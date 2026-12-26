import { onBeforeUnmount, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from "vue";

const MOBILE_QUERY = "(max-width: 767px)";
type View = Window & typeof globalThis;

function resolveView(view?: MaybeRefOrGetter<Window | undefined>): View | undefined {
  const target = toValue(view) ?? (typeof window === "undefined" ? undefined : window);
  return target && typeof target.matchMedia === "function" ? (target as View) : undefined;
}

export function useMobileViewport(view?: MaybeRefOrGetter<Window | undefined>): Ref<boolean> {
  const isMobile = ref(false);
  let query: MediaQueryList | null = null;
  const onChange = (event: MediaQueryListEvent) => {
    isMobile.value = event.matches;
  };
  const detach = () => {
    query?.removeEventListener("change", onChange);
    query = null;
    isMobile.value = false;
  };

  watch(
    () => resolveView(view),
    (target) => {
      detach();
      if (!target) return;
      query = target.matchMedia(MOBILE_QUERY);
      isMobile.value = query.matches;
      query.addEventListener("change", onChange);
    },
    { immediate: true },
  );
  onBeforeUnmount(detach);
  return isMobile;
}
