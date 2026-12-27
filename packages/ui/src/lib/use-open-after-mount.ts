import { computed, onMounted, ref } from "vue";

export interface OpenAfterMountProps {
  open?: boolean;
  defaultOpen?: boolean;
}

/**
 * Mounts an initially-open dialog closed, then opens it in the mounted hook so
 * Reka plays the same enter transition as a later controlled open.
 */
export function useOpenAfterMount(
  props: OpenAfterMountProps,
  onOpenChange: (open: boolean) => void,
) {
  const ownsOpen = props.open === undefined && props.defaultOpen === true;
  const held = ref((props.open ?? props.defaultOpen) === true);
  const ownOpen = ref(true);

  onMounted(() => {
    held.value = false;
  });

  const open = computed(() => {
    if (held.value) return false;
    return ownsOpen && props.open === undefined ? ownOpen.value : props.open;
  });

  const handleOpenChange = (next: boolean) => {
    if (ownsOpen && props.open === undefined) ownOpen.value = next;
    onOpenChange(next);
  };

  return {
    open,
    defaultOpen: ownsOpen ? undefined : props.defaultOpen,
    handleOpenChange,
  };
}
