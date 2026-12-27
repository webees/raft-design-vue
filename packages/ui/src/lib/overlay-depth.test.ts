import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import {
  OverlayLayer,
  OverlayLayerProvider,
  useEnclosingOverlayKind,
  useParentOverlayKind,
  useStackedOnKind,
} from "./overlay-depth";

const ParentProbe = defineComponent({
  setup() {
    const parent = useParentOverlayKind();
    return () => h("i", { "data-parent": parent.value ?? "" });
  },
});

const EnclosingProbe = defineComponent({
  setup() {
    const enclosing = useEnclosingOverlayKind();
    return () => h("i", { "data-enclosing": enclosing.value ?? "" });
  },
});

const StackedProbe = defineComponent({
  setup() {
    const stacked = useStackedOnKind();
    return () => h("i", { "data-stacked": stacked.value ?? "" });
  },
});

describe("overlay depth", () => {
  it("has no parent at the top level", () => {
    const wrapper = mount(OverlayLayer, {
      props: { kind: "dialog", modal: true },
      slots: { default: () => h(ParentProbe) },
    });
    expect(wrapper.get("i").attributes("data-parent")).toBe("");
  });

  it("reports the surface a nested popup is drawn in", () => {
    const wrapper = mount(OverlayLayer, {
      props: { kind: "drawer", modal: true },
      slots: {
        default: () =>
          h(OverlayLayer, { kind: "dialog", modal: true }, { default: () => h(ParentProbe) }),
      },
    });
    expect(wrapper.get("i").attributes("data-parent")).toBe("drawer");
  });

  it("lets a root read the surface it is written in", () => {
    const wrapper = mount(OverlayLayer, {
      props: { kind: "drawer", modal: true },
      slots: { default: () => h(EnclosingProbe) },
    });
    expect(wrapper.get("i").attributes("data-enclosing")).toBe("drawer");
  });

  it("falls back to the last modal opened in the document", () => {
    const first = mount(OverlayLayer, { props: { kind: "drawer", modal: true } });
    const second = mount(OverlayLayer, {
      props: { kind: "dialog", modal: true },
      slots: { default: () => h(StackedProbe) },
    });
    return nextTick().then(() => {
      expect(second.get("i").attributes("data-stacked")).toBe("drawer");
      second.unmount();
      first.unmount();
    });
  });

  it("treats a non-modal layer as transparent and supports the provider", () => {
    const wrapper = mount({
      render: () =>
        h("div", null, [
          h(OverlayLayer, { kind: "drawer", modal: false }, { default: () => h(StackedProbe) }),
          h(
            OverlayLayerProvider,
            { kind: "dialog", modal: true },
            {
              default: () =>
                h(OverlayLayer, { kind: "drawer", modal: true }, { default: () => h(ParentProbe) }),
            },
          ),
        ]),
    });
    expect(wrapper.find('[data-stacked=""]').exists()).toBe(true);
    expect(wrapper.find('[data-parent="dialog"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-stacked=""]')).toHaveLength(1);
    wrapper.unmount();
  });
});
