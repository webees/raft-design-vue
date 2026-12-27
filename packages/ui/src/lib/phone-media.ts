import {
  computed,
  getCurrentInstance,
  onBeforeUnmount,
  ref,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
} from "vue";

/**
 * A phone: a touch screen narrower than the desktop layout. Narrow windows with
 * a mouse and wide touch tablets keep desktop behaviour.
 */
const PHONE_MEDIA_QUERY = "(width < 48rem) and (pointer: coarse)";

/** Whether PHONE_MEDIA_QUERY matches in `view`, or in the page window by default. */
export function usePhoneMedia(view?: MaybeRefOrGetter<Window | undefined>): ComputedRef<boolean> {
  const matches = ref(false);
  let media: MediaQueryList | undefined;
  const onChange = (event: MediaQueryListEvent) => {
    matches.value = event.matches;
  };

  const subscribe = () => {
    media?.removeEventListener("change", onChange);
    media = undefined;
    const target = toValue(view) ?? (typeof window === "undefined" ? undefined : window);
    if (typeof target?.matchMedia !== "function") {
      matches.value = false;
      return;
    }
    media = target.matchMedia(PHONE_MEDIA_QUERY);
    matches.value = media.matches;
    media.addEventListener("change", onChange);
  };

  watch(() => toValue(view), subscribe, { immediate: true });
  if (getCurrentInstance()) {
    onBeforeUnmount(() => media?.removeEventListener("change", onChange));
  }
  return computed(() => matches.value);
}
