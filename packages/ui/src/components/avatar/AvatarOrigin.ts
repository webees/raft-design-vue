import { computed, defineComponent, h, type Component, type PropType, type StyleValue } from "vue";
import { AvatarRoot, Primitive, injectAvatarRootContext } from "reka-ui";

import { avatarVariants } from "./avatar.variants";

const originProps = {
  as: { type: [String, Object] as PropType<string | Component>, default: "span" },
  asChild: Boolean,
};

const AvatarOriginSurface = defineComponent({
  name: "RaftAvatarOriginSurface",
  inheritAttrs: false,
  props: originProps,
  setup(props, { attrs, slots }) {
    const { imageLoadingStatus } = injectAvatarRootContext();
    const originClass = computed(() =>
      avatarVariants({
        originLogo: imageLoadingStatus.value === "loaded",
      }).origin({ className: attrs.class as string | undefined }),
    );
    const rootAttrs = computed(() => {
      const { class: _class, style, ...rest } = attrs;
      return {
        ...rest,
        "data-slot": (attrs["data-slot"] as string | undefined) ?? "avatar-origin",
        "data-type": (attrs["data-type"] as string | undefined) ?? "server",
        class: originClass.value,
        style: style as StyleValue,
      };
    });
    return () =>
      h(
        Primitive,
        {
          ...rootAttrs.value,
          as: props.as,
          asChild: props.asChild,
        },
        { default: () => slots.default?.() },
      );
  },
});

export const AvatarOrigin = defineComponent({
  name: "RaftAvatarOrigin",
  inheritAttrs: false,
  props: originProps,
  setup(props, { attrs, slots }) {
    return () =>
      h(
        AvatarRoot,
        {
          ...attrs,
          asChild: true,
        },
        {
          default: () =>
            h(
              AvatarOriginSurface,
              {
                as: props.as,
                asChild: props.asChild,
              },
              { default: () => slots.default?.() },
            ),
        },
      );
  },
});
