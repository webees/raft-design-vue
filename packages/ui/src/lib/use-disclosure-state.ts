import { computed, ref } from "vue";
import { providePopupAnchorClose } from "./popup-anchor-dismiss";

/** Defaults shared by every `open` / `defaultOpen` root. */
export const DISCLOSURE_DEFAULTS = { defaultOpen: false, open: undefined } as const;

/** Controlled/uncontrolled `open` state shared by every disclosure root. */
function useDisclosureState(
  props: { open?: boolean; defaultOpen?: boolean },
  emit: (event: "update:open", value: boolean) => void,
) {
  const internal = ref(props.defaultOpen ?? false);
  const open = computed(() => props.open ?? internal.value);
  const update = (value: boolean) => {
    if (props.open === undefined) internal.value = value;
    emit("update:open", value);
  };
  return { open, update };
}

/** Disclosure state plus the anchor-dismiss wiring every popup root shares. */
export function useDisclosureRoot(
  props: { open?: boolean; defaultOpen?: boolean },
  emit: (event: "update:open", value: boolean) => void,
) {
  const state = useDisclosureState(props, emit);
  providePopupAnchorClose(() => state.update(false));
  return state;
}
