import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import TextLink from "./TextLink.vue";
import TextLinkDownloadIcon from "./TextLinkDownloadIcon.vue";
import TextLinkExternalIcon from "./TextLinkExternalIcon.vue";

describe("TextLink", () => {
  it("renders a native button by default", () => {
    const wrapper = mount(TextLink, {
      props: { variant: "strong" },
      slots: { default: "Create" },
    });

    expect(wrapper.element.tagName).toBe("BUTTON");
    expect(wrapper.attributes("type")).toBe("button");
    expect(wrapper.attributes("data-slot")).toBe("text-link");
    expect(wrapper.classes()).toContain("font-semibold");
  });

  it("keeps caller data-slot overrides and does not native-disable from aria-disabled", () => {
    const wrapper = mount(TextLink, {
      attrs: { "aria-disabled": "true", "data-slot": "custom-link" },
      slots: { default: "Create" },
    });

    expect(wrapper.attributes("aria-disabled")).toBe("true");
    expect(wrapper.attributes("disabled")).toBeUndefined();
    expect(wrapper.attributes("data-slot")).toBe("custom-link");
  });

  it("renders inline text with button semantics when nativeButton is false", async () => {
    const wrapper = mount(TextLink, {
      props: { nativeButton: false, disabled: true },
      slots: { default: "Create" },
    });

    expect(wrapper.element.tagName).toBe("SPAN");
    expect(wrapper.attributes("role")).toBe("button");
    expect(wrapper.attributes("tabindex")).toBe("-1");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
    expect(wrapper.classes()).toContain("box-decoration-clone");
  });

  it("forwards aria-disabled without changing inline interaction semantics", async () => {
    const onClick = vi.fn();
    const wrapper = mount(TextLink, {
      props: { nativeButton: false },
      attrs: { "aria-disabled": "true", onClick },
      slots: { default: "Create" },
      attachTo: document.body,
    });

    await wrapper.trigger("keydown", { key: "Enter" });

    expect(wrapper.attributes("tabindex")).toBe("0");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
    expect(onClick).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it("activates with Enter and Space", async () => {
    const wrapper = mount(TextLink, {
      props: { nativeButton: false },
      slots: { default: "Create" },
      attachTo: document.body,
    });

    let clicks = 0;
    wrapper.element.addEventListener("click", () => clicks++);
    await wrapper.trigger("keydown", { key: "Enter" });
    expect(clicks).toBe(1);
    await wrapper.trigger("keydown", { key: " " });
    expect(clicks).toBe(1);
    await wrapper.trigger("keyup", { key: " " });
    expect(clicks).toBe(2);
    wrapper.unmount();
  });

  it("suppresses pointer activation while disabled", async () => {
    const onClick = vi.fn();
    const onKeydown = vi.fn();
    const onKeyup = vi.fn();
    const onMousedown = vi.fn();
    const onPointerdown = vi.fn();
    const wrapper = mount(TextLink, {
      props: { nativeButton: false, disabled: true },
      attrs: { onClick, onKeydown, onKeyup, onMousedown, onPointerdown },
      slots: { default: "Create" },
      attachTo: document.body,
    });

    await wrapper.trigger("pointerdown");
    await wrapper.trigger("mousedown");
    await wrapper.trigger("click");
    await wrapper.trigger("keydown", { key: "Enter" });
    await wrapper.trigger("keyup", { key: " " });

    expect(onClick).not.toHaveBeenCalled();
    expect(onKeydown).not.toHaveBeenCalled();
    expect(onKeyup).not.toHaveBeenCalled();
    expect(onMousedown).not.toHaveBeenCalled();
    expect(onPointerdown).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("runs preserved pointer and keyboard handlers once", async () => {
    const onKeydown = vi.fn();
    const onKeyup = vi.fn();
    const onMousedown = vi.fn();
    const onPointerdown = vi.fn();
    const wrapper = mount(TextLink, {
      props: { nativeButton: false },
      attrs: { onKeydown, onKeyup, onMousedown, onPointerdown },
      slots: { default: "Create" },
      attachTo: document.body,
    });

    await wrapper.trigger("pointerdown");
    await wrapper.trigger("mousedown");
    await wrapper.trigger("keydown", { key: "Enter" });
    await wrapper.trigger("keyup", { key: " " });

    expect(onPointerdown).toHaveBeenCalledTimes(1);
    expect(onMousedown).toHaveBeenCalledTimes(1);
    expect(onKeydown).toHaveBeenCalledTimes(1);
    expect(onKeyup).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it("uses a custom link element without button-only attributes", () => {
    const wrapper = mount(TextLink, {
      props: { as: "a" },
      attrs: { href: "#create" },
      slots: { default: "Create one" },
    });

    expect(wrapper.element.tagName).toBe("A");
    expect(wrapper.attributes("href")).toBe("#create");
    expect(wrapper.attributes("type")).toBeUndefined();
    expect(wrapper.attributes("role")).toBeUndefined();
    expect(wrapper.attributes("tabindex")).toBeUndefined();
    expect(wrapper.classes()).not.toContain("box-decoration-clone");
  });

  it("rebinds keyboard activation when the rendered element changes", async () => {
    const onClick = vi.fn();
    const wrapper = mount(TextLink, {
      props: { nativeButton: true },
      attrs: { onClick },
      slots: { default: "Create" },
      attachTo: document.body,
    });

    await wrapper.setProps({ nativeButton: false });
    await wrapper.trigger("keydown", { key: "Enter" });

    expect(wrapper.element.tagName).toBe("SPAN");
    expect(onClick).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it("adds the touch hit-area classes only to the button form", async () => {
    const button = mount(TextLink, { slots: { default: "Create" } });
    const inline = mount(TextLink, {
      props: { nativeButton: false },
      slots: { default: "Create" },
    });

    expect(button.classes().some((name) => name.includes("pointer-coarse:after"))).toBe(true);
    expect(inline.classes().some((name) => name.includes("pointer-coarse:after"))).toBe(false);
    expect(inline.classes()).not.toContain("relative");
  });

  it("keeps the inline data-slot fixed and preserves keyboard modifiers", async () => {
    const onClick = vi.fn();
    const wrapper = mount(TextLink, {
      props: { nativeButton: false },
      attrs: { "data-slot": "caller-slot", onClick },
      slots: { default: "Create" },
      attachTo: document.body,
    });

    await wrapper.trigger("keydown", { key: "Enter", metaKey: true });

    expect(wrapper.attributes("data-slot")).toBe("text-link");
    expect(onClick.mock.calls[0]?.[0]?.metaKey).toBe(true);
    wrapper.unmount();
  });

  it("gives an inline link button semantics without cancelling native Enter", async () => {
    const onClick = vi.fn();
    const wrapper = mount(TextLink, {
      props: { nativeButton: false, asChild: true },
      attrs: { onClick },
      slots: { default: "<a href='#docs'>Docs</a>" },
      attachTo: document.body,
    });

    await wrapper.trigger("keydown", { key: "Enter" });
    expect(onClick).not.toHaveBeenCalled();
    await wrapper.trigger("keydown", { key: " " });
    await wrapper.trigger("keyup", { key: " " });

    expect(wrapper.element.tagName).toBe("A");
    expect(wrapper.attributes("role")).toBe("button");
    expect(wrapper.attributes("tabindex")).toBe("0");
    expect(wrapper.attributes("type")).toBeUndefined();
    expect(onClick).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it("renders an accessible external-link marker", () => {
    const wrapper = mount(TextLinkExternalIcon, { props: { label: "opens in a new tab" } });
    expect(wrapper.attributes("aria-hidden")).toBeUndefined();
    expect(wrapper.find("svg").attributes("aria-hidden")).toBe("true");
    expect(wrapper.find(".sr-only").element.textContent).toBe(" opens in a new tab");
    expect(wrapper.find(".sr-only").text()).toBe("opens in a new tab");
    expect(wrapper.attributes("data-slot")).toBe("text-link-external-icon");
  });

  it("keeps caller class on icon markers and the built-in data-slot", () => {
    const wrapper = mount(TextLinkExternalIcon, {
      attrs: { class: "custom-mark", "data-slot": "custom-mark" },
    });

    expect(wrapper.classes()).toContain("custom-mark");
    expect(wrapper.attributes("data-slot")).toBe("text-link-external-icon");
  });

  it("labels the download marker without exposing the svg", () => {
    const wrapper = mount(TextLinkDownloadIcon, { props: { label: "downloads a file" } });

    expect(wrapper.attributes("data-slot")).toBe("text-link-download-icon");
    expect(wrapper.find("svg").attributes("aria-hidden")).toBe("true");
    expect(wrapper.find(".sr-only").element.textContent).toBe(" downloads a file");
  });
});
