import { defineComponent, h } from "vue";

import { cn } from "../../lib/cn";
import { siteDomain } from "./site-domain.variants";

export const SiteDomain = defineComponent({
  name: "RaftSiteDomain",
  inheritAttrs: false,
  props: { host: { type: String, required: true } },
  setup(props, { attrs }) {
    const { class: attrClass, ...rest } = attrs;
    return () =>
      h(
        "span",
        {
          "data-slot": (attrs["data-slot"] as string | undefined) ?? "site-domain",
          ...rest,
          class: siteDomain({ className: cn(attrClass) }),
        },
        [h("bdi", { dir: "ltr" }, props.host)],
      );
  },
});
