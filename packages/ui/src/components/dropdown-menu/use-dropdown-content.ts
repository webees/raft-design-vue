import { cn } from "../../lib/cn";
import { dropdownMenu } from "./dropdown-menu.variants";

/** Class and attribute plumbing shared by the menu content and sub-content. */
export function useDropdownContent() {
  const attrs = useAttrs();
  return {
    vars: {
      "--available-height": "var(--reka-dropdown-menu-content-available-height)",
      "--available-width": "var(--reka-dropdown-menu-content-available-width)",
    },
    positionerClass: computed(() => dropdownMenu().positioner()),
    contentClass: computed(() =>
      dropdownMenu().content({ class: cn("p-0", attrs.class as string | undefined) }),
    ),
    contentAttrs: computed(() => {
      const { class: _class, ...rest } = attrs;
      return rest;
    }),
  };
}
