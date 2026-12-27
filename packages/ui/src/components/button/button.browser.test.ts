import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";

import "../../styles.css";
import Button from "./Button.vue";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

function mountButton(props: Record<string, unknown>, attrs: Record<string, unknown> = {}) {
  const wrapper = mount(Button, {
    props,
    attrs,
    attachTo: document.body,
    slots: {
      default: () => h("a", { href: "#docs" }, "Docs"),
    },
  });
  mounted.push(wrapper);
  return wrapper;
}

describe("Button in a real browser", () => {
  it("keeps an asChild link as the root and renders the button content inside it", async () => {
    const onClick = vi.fn();
    const wrapper = mountButton({ asChild: true }, { onClick });
    const link = wrapper.get("a");

    expect(link.attributes("type")).toBeUndefined();
    expect(link.get("[data-slot=button-content]").text()).toBe("Docs");
    await userEvent.click(link.element);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("activates a non-native asChild control from the keyboard", async () => {
    const onClick = vi.fn();
    const wrapper = mount(Button, {
      props: { asChild: true },
      attrs: { onClick },
      attachTo: document.body,
      slots: { default: () => h("div", "Docs") },
    });
    mounted.push(wrapper);
    const control = wrapper.get("[role=button]");
    (control.element as HTMLElement).focus();

    await userEvent.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("blocks an aria-disabled asChild link without adding a native disabled attribute", async () => {
    const onClick = vi.fn();
    const wrapper = mountButton({ asChild: true, disabled: true }, { onClick });
    const link = wrapper.get("a");

    expect(link.attributes("aria-disabled")).toBe("true");
    expect(link.attributes("disabled")).toBeUndefined();
    link.element.click();
    expect(onClick).not.toHaveBeenCalled();
  });
});
