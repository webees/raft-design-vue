import { mount } from "@vue/test-utils";
import { nextTick, reactive, type VNodeChild } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import MessageForwardedBundle from "./MessageForwardedBundle.vue";
import MessageForwardedBundleFooter from "./MessageForwardedBundleFooter.vue";
import MessageForwardedBundleFooterAction from "./MessageForwardedBundleFooterAction.vue";
import MessageForwardedBundleItems from "./MessageForwardedBundleItems.vue";
import {
  MessageForwardedBundleItem,
  MessageForwardedBundleItemContent,
} from "./message-forwarded-bundle-parts";
import { forwardedBundleFoldKey, type ForwardedBundleFold } from "./message-forwarded-bundle-fold";

const originalResizeObserver = globalThis.ResizeObserver;

/**
 * jsdom has no layout: `getBoundingClientRect` always reports 0. The fold is
 * measured from real boxes, so the stub serves every element a fixed height.
 */
function stubRowHeight(height: number) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    height,
    width: 320,
    top: 0,
    left: 0,
    right: 320,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
}

function mountBundle(foldLineLimit?: number) {
  return mount(MessageForwardedBundle, {
    slots: {
      default: () => [
        h(
          MessageForwardedBundleItems,
          { foldLineLimit },
          {
            default: () =>
              h(MessageForwardedBundleItem, null, {
                default: () => h(MessageForwardedBundleItemContent, null, () => "Forwarded"),
              }),
          },
        ),
        h(MessageForwardedBundleFooter),
      ],
    },
  });
}

describe("message-forwarded-bundle fold", () => {
  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
    vi.restoreAllMocks();
  });

  it("stays open when the items fit the fold", async () => {
    stubRowHeight(20);
    const wrapper = mountBundle(8);
    await wrapper.vm.$nextTick();

    expect(wrapper.find('[data-slot="message-embed-content"]').attributes("style")).toBeUndefined();
  });

  it("folds measured content past the line limit", async () => {
    stubRowHeight(80);
    const wrapper = mountBundle(1);
    await wrapper.vm.$nextTick();

    expect(wrapper.find('[data-slot="message-embed-content"]').attributes("style")).toContain(
      "max-height: 20px",
    );
  });

  it("updates the provided line limit when the bundle prop changes", async () => {
    stubRowHeight(80);
    const wrapper = mount(MessageForwardedBundle, {
      props: { foldLineLimit: 1 },
      slots: {
        default: () => [
          h(MessageForwardedBundleItems, null, {
            default: () =>
              h(MessageForwardedBundleItem, null, {
                default: () => h(MessageForwardedBundleItemContent, null, () => "Forwarded"),
              }),
          }),
          h(MessageForwardedBundleFooter),
        ],
      },
    });
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[data-slot="message-embed-content"]').attributes("style")).toContain(
      "max-height: 20px",
    );

    await wrapper.setProps({ foldLineLimit: 2 });
    expect(wrapper.find('[data-slot="message-embed-content"]').attributes("style")).toContain(
      "max-height: 40px",
    );
  });

  it("lets callers override data-slot and button type", () => {
    const bundle = mount(MessageForwardedBundle, {
      attrs: { "data-slot": "custom-bundle" },
      slots: { default: () => "Forwarded" },
    });
    expect(bundle.find('[data-slot="custom-bundle"]').exists()).toBe(true);

    const action = mount(MessageForwardedBundleFooterAction, {
      attrs: { type: "submit", "data-slot": "custom-footer-action" },
      slots: { default: () => "Show more" },
    });
    expect(action.find('[data-slot="custom-footer-action"]').attributes("type")).toBe("submit");
  });
});

describe("message-forwarded-bundle footer action", () => {
  function makeFold(overrides: Partial<ForwardedBundleFold> = {}): ForwardedBundleFold {
    return {
      auto: false,
      collapsed: false,
      foldable: false,
      foldLineLimit: 3,
      reportFold: vi.fn(),
      toggle: vi.fn(),
      ...overrides,
    };
  }

  function mountAction(options: {
    fold?: ForwardedBundleFold;
    props?: { expandedContent?: string };
    attrs?: Record<string, unknown>;
    slots?: Record<string, () => VNodeChild>;
  }) {
    return mount(MessageForwardedBundleFooterAction, {
      props: options.props,
      attrs: options.attrs,
      slots: options.slots,
      global: {
        provide: options.fold ? { [forwardedBundleFoldKey]: options.fold } : {},
      },
    });
  }

  it("behaves as a plain button without a component-owned fold", async () => {
    const wrapper = mountAction({ slots: { default: () => "Show more" } });
    expect(wrapper.attributes("aria-expanded")).toBeUndefined();
    await wrapper.trigger("click");
    expect(wrapper.text()).toBe("Show more");
  });

  it("ignores expandedContent and announces no state in controlled mode", () => {
    const wrapper = mountAction({
      fold: makeFold(),
      props: { expandedContent: "Expanded" },
      slots: { default: () => "Show more" },
    });
    expect(wrapper.attributes("aria-expanded")).toBeUndefined();
    expect(wrapper.text()).toBe("Show more");
  });

  it("renders the expanded input by precedence and toggles unless prevented", async () => {
    const toggle = vi.fn();
    const fold = reactive({ ...makeFold({ auto: true, collapsed: false, toggle }) });
    const wrapper = mountAction({
      fold,
      props: { expandedContent: "Prop content" },
      slots: {
        default: () => "Show more",
        expanded: () => "Expanded slot",
      },
    });
    expect(wrapper.attributes("aria-expanded")).toBe("true");
    expect(wrapper.text()).toBe("Prop content");

    await wrapper.trigger("click");
    expect(toggle).toHaveBeenCalledTimes(1);

    fold.collapsed = true;
    await nextTick();
    expect(wrapper.attributes("aria-expanded")).toBe("false");
    expect(wrapper.text()).toBe("Show more");

    const slotWrapper = mountAction({
      fold: makeFold({ auto: true, collapsed: false }),
      slots: {
        default: () => "Show more",
        expanded: () => "Expanded slot",
      },
    });
    expect(slotWrapper.attributes("aria-expanded")).toBe("true");
    expect(slotWrapper.text()).toBe("Expanded slot");
  });

  it("does not toggle when the caller prevents the click default", async () => {
    const toggle = vi.fn();
    const wrapper = mountAction({
      fold: makeFold({ auto: true, collapsed: true, toggle }),
      attrs: { onClick: (event: MouseEvent) => event.preventDefault() },
      slots: { default: () => "Show more" },
    });
    await wrapper.trigger("click");
    expect(toggle).not.toHaveBeenCalled();
  });
});
