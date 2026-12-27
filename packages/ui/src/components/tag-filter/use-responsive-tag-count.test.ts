import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useResponsiveTagCount } from "./use-responsive-tag-count";

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  observe = vi.fn();
  disconnect = vi.fn();
  constructor(public callback: () => void) {
    FakeResizeObserver.instances.push(this);
  }
}

type Api = ReturnType<typeof useResponsiveTagCount>;

function mountHost(
  props: {
    attached?: boolean;
    count?: number;
    enabled?: boolean;
    maxWidth?: string;
    ownCapOnly?: boolean;
    showMore?: boolean;
    token?: string;
  } = {},
) {
  let api!: Api;
  const Host = defineComponent({
    props: {
      attached: { type: Boolean, default: true },
      count: { type: Number, default: 2 },
      enabled: { type: Boolean, default: true },
      maxWidth: { type: String, default: "120px" },
      ownCapOnly: { type: Boolean, default: false },
      showMore: { type: Boolean, default: true },
      token: { type: String, default: "a" },
    },
    setup(componentProps) {
      api = useResponsiveTagCount(
        () => componentProps.enabled,
        () => componentProps.count,
        () => componentProps.ownCapOnly,
        () => componentProps.token,
      );
      return {};
    },
    render() {
      const root = h(
        "div",
        {
          ref: api.rootRef,
          "data-testid": "root",
          style: {
            columnGap: "8px",
            paddingInlineEnd: "4px",
            maxWidth: this.maxWidth,
          },
        },
        [
          h("div", { ref: api.measureRef }, [
            h("span", { "data-measure": "tag", "data-testid": "tag-a" }),
            h("span", { "data-measure": "tag", "data-testid": "tag-b" }),
            h("span", { "data-measure": "fixed", "data-testid": "fixed" }),
            ...(this.showMore
              ? [h("span", { "data-measure": "more", "data-testid": "more" })]
              : []),
          ]),
        ],
      );
      return this.attached ? h("div", { "data-testid": "parent" }, [root]) : root;
    },
  });
  const wrapper = mount(Host, {
    props,
    attachTo: props.attached === false ? undefined : document.body,
  });
  return { api, wrapper };
}

function widthOf(wrapper: ReturnType<typeof mount>, testId: string, width: number) {
  const element = wrapper.get(`[data-testid=${testId}]`).element;
  element.getBoundingClientRect = () => ({ width }) as DOMRect;
}

afterEach(() => {
  FakeResizeObserver.instances = [];
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("useResponsiveTagCount", () => {
  it("measures tags against the parent, own width and finite max width", async () => {
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    const { api, wrapper } = mountHost({ enabled: false });
    expect(api.fit()).toBe(2);
    expect(FakeResizeObserver.instances).toHaveLength(0);

    await wrapper.setProps({ enabled: true });
    expect(FakeResizeObserver.instances).toHaveLength(1);
    widthOf(wrapper, "tag-a", 30);
    widthOf(wrapper, "tag-b", 30);
    widthOf(wrapper, "fixed", 20);
    widthOf(wrapper, "more", 10);
    Object.defineProperty(wrapper.get("[data-testid=parent]").element, "clientWidth", {
      configurable: true,
      value: 200,
    });
    FakeResizeObserver.instances[0]!.callback();
    expect(api.fit()).toBe(2);

    await wrapper.setProps({ count: 1 });
    expect(api.fit()).toBe(1);
    await wrapper.setProps({ count: 3 });
    expect(api.fit()).toBe(2);

    widthOf(wrapper, "tag-a", 200);
    widthOf(wrapper, "tag-b", 200);
    await wrapper.setProps({ token: "wide" });
    expect(api.fit()).toBe(1);

    await wrapper.setProps({ maxWidth: "none", showMore: false, token: "unbounded" });
    expect(api.fit()).toBe(1);
    await wrapper.setProps({ ownCapOnly: true, token: "cap" });
    expect(api.fit()).toBe(2);
    wrapper.unmount();
    expect(
      FakeResizeObserver.instances.some((observer) => observer.disconnect.mock.calls.length > 0),
    ).toBe(true);
  });

  it("stays inert without a parent or a ResizeObserver constructor", async () => {
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    const detached = mountHost({ attached: false, count: 4, enabled: false, maxWidth: "140px" });
    widthOf(detached.wrapper, "tag-a", 30);
    widthOf(detached.wrapper, "tag-b", 30);
    widthOf(detached.wrapper, "fixed", 20);
    widthOf(detached.wrapper, "more", 10);
    expect(detached.api.fit()).toBe(4);
    detached.wrapper.get("[data-testid=root]").element.remove();
    await detached.wrapper.setProps({ enabled: true });
    expect(detached.api.fit()).toBe(2);
    expect(FakeResizeObserver.instances).toHaveLength(0);
    detached.wrapper.unmount();

    vi.stubGlobal("ResizeObserver", undefined);
    const attached = mountHost({
      count: 4,
      enabled: false,
      maxWidth: "140px",
      ownCapOnly: true,
    });
    widthOf(attached.wrapper, "tag-a", 30);
    widthOf(attached.wrapper, "tag-b", 30);
    widthOf(attached.wrapper, "fixed", 20);
    widthOf(attached.wrapper, "more", 10);
    await attached.wrapper.setProps({ enabled: true });
    expect(attached.api.fit()).toBe(2);
    expect(FakeResizeObserver.instances).toHaveLength(0);
    attached.wrapper.unmount();
  });
});
