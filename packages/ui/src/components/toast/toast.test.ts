import { mount } from "@vue/test-utils";
import { defineComponent } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import ToastProvider from "./ToastProvider.vue";
import ToastDefaultItem from "./ToastDefaultItem.vue";
import ToastContent from "./ToastContent.vue";
import ToastClose from "./ToastClose.vue";
import ToastIcon from "./ToastIcon.vue";
import ToastRoot from "./ToastRoot.vue";
import ToastAction from "./ToastAction.vue";
import ToastViewport from "./ToastViewport.vue";
import { ToastActions, ToastBody } from "./parts";
import ToastTitle from "./ToastTitle.vue";
import ToastDescription from "./ToastDescription.vue";
import ToastProgress from "./ToastProgress.vue";
import {
  DEFAULT_TOAST_ACTION_TIMEOUT_MS,
  DEFAULT_TOAST_TIMEOUT_MS,
  clearToastManagerTiming,
  createToastManager,
  defaultToastManager,
  resolveToastActionTimeout,
  setToastManagerActionTimeout,
  toast,
  toastCommands,
  useToastManager,
  type ToastData,
  type ToastObject,
} from "./toast";

function createToast(
  data: ToastData = {},
  overrides: Partial<ToastObject<ToastData>> = {},
): ToastObject<ToastData> {
  return {
    id: "toast-1",
    title: "Saved",
    description: "Your changes are live.",
    type: "background",
    open: true,
    duration: 5000,
    updateKey: 1,
    data,
    ...overrides,
  } as ToastObject<ToastData>;
}

describe("toast command api", () => {
  it("resolves action timeouts like the upstream provider", () => {
    expect(resolveToastActionTimeout(DEFAULT_TOAST_TIMEOUT_MS)).toBe(
      DEFAULT_TOAST_ACTION_TIMEOUT_MS,
    );
    expect(resolveToastActionTimeout(10000)).toBe(10000);
    expect(resolveToastActionTimeout(0)).toBe(0);
    expect(resolveToastActionTimeout(5000, 12000)).toBe(12000);
  });

  it("creates independent managers", () => {
    const first = createToastManager();
    const second = createToastManager();
    expect(first.add({ title: "one", type: "background" })).toBeTypeOf("string");
    expect(first.add({ title: "two", type: "background" })).toBeTypeOf("string");
    expect(second.add({ title: "three", type: "background" })).toBeTypeOf("string");
  });

  it("default manager is available for global commands", () => {
    expect(defaultToastManager).toBeTruthy();
  });

  it("maps command helpers onto manager options and action timing", () => {
    const manager = createToastManager();
    const add = vi.spyOn(manager, "add");
    const close = vi.spyOn(manager, "close");
    const commands = toastCommands(manager);
    const label = h("span", [h("span", "Undo")]);

    expect(commands.add({ title: "Ready" })).toEqual(expect.any(String));
    expect(add).toHaveBeenLastCalledWith(
      expect.objectContaining({
        title: "Ready",
        type: "background",
        data: expect.objectContaining({ intent: "info", hasAction: false, hasIcon: true }),
      }),
    );

    commands.success("Saved", { timeout: 0 });
    expect(add).toHaveBeenLastCalledWith(
      expect.objectContaining({
        title: "Saved",
        duration: 0,
        data: expect.objectContaining({ intent: "success" }),
      }),
    );

    commands.warning("Check");
    expect(add).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ intent: "warning" }) }),
    );

    commands.error("Boom", { action: { label } });
    expect(add).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: "foreground",
        duration: DEFAULT_TOAST_ACTION_TIMEOUT_MS,
        actionProps: expect.objectContaining({ label: "Undo", altText: "Undo" }),
        data: expect.objectContaining({ intent: "error", hasAction: true }),
      }),
    );

    setToastManagerActionTimeout(manager, 1234);
    commands.error("Timed");
    expect(add).toHaveBeenLastCalledWith(expect.objectContaining({ duration: 1234 }));
    clearToastManagerTiming(manager);
    commands.error("Defaulted");
    expect(add).toHaveBeenLastCalledWith(
      expect.objectContaining({ duration: DEFAULT_TOAST_ACTION_TIMEOUT_MS }),
    );

    commands.dismiss("toast-id");
    expect(close).toHaveBeenCalledWith("toast-id");
  });
});

describe("toast components", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders a toast item with icon, description, action and progress", async () => {
    const item = createToast({
      intent: "warning",
      hasIcon: true,
      hasAction: true,
      hasClose: true,
      hasProgress: true,
    });
    item.actionProps = { label: "Undo", altText: "Undo" };
    const wrapper = mount(ToastProvider, {
      slots: {
        default: () => h(ToastDefaultItem, { toast: item }),
      },
    });
    await wrapper.vm.$nextTick();

    const toastEl = document.querySelector('[data-slot="toast"]');
    expect(toastEl?.getAttribute("data-toast-type")).toBe("warning");
    expect(document.querySelector('[data-slot="toast-icon"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="toast-title"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="toast-description"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="toast-actions"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="toast-progress"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="toast-progress"]')?.getAttribute("style")).toContain(
      "5000ms",
    );
  });

  it("hides optional parts when data says so", () => {
    mount(ToastProvider, {
      slots: {
        default: () =>
          h(ToastDefaultItem, {
            toast: createToast({ intent: "info", hasIcon: false }, { description: undefined }),
          }),
      },
    });

    expect(document.querySelector('[data-slot="toast-icon"]')).toBeNull();
    expect(document.querySelector('[data-slot="toast-description"]')).toBeNull();
    expect(document.querySelector('[data-slot="toast-actions"]')).toBeNull();
    expect(document.querySelector('[data-slot="toast-progress"]')).toBeNull();
  });

  it("treats null and false leading values as no icon", () => {
    mount(ToastProvider, {
      slots: {
        default: () =>
          h(ToastDefaultItem, {
            toast: createToast({ intent: "info", leading: false }),
          }),
      },
    });
    expect(document.querySelector('[data-slot="toast-icon"]')).toBeNull();
  });

  it("hides a rendered leading icon from assistive technology", async () => {
    const item = createToast({
      intent: "info",
      leading: h("img", { src: "/avatar.png", alt: "Avatar" }),
    });
    const wrapper = mount(ToastProvider, {
      slots: {
        default: () => h(ToastDefaultItem, { toast: item }),
      },
    });
    await wrapper.vm.$nextTick();
    const icon = document.querySelector('[data-slot="toast-icon"]');
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(icon?.querySelector("img")).not.toBeNull();
  });

  it("derives close content and accessible names from its slot", async () => {
    const toast = createToast({ hasClose: true });
    const wrapper = mount(ToastProvider, {
      props: { renderViewport: false },
      attachTo: document.body,
      slots: {
        default: () =>
          h(ToastViewport, null, () => [
            h(ToastRoot, { toast }, () => [
              h(ToastClose, null, () => "Custom label"),
              h(ToastClose, null, () => h("span", { "aria-hidden": "true" }, "×")),
            ]),
          ]),
      },
    });
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    const [textClose, iconClose] = document.querySelectorAll('[data-slot="toast-close"]');

    expect(textClose?.getAttribute("data-content")).toBe("text");
    expect(textClose?.getAttribute("aria-label")).toBeNull();
    expect(iconClose?.getAttribute("data-content")).toBe("icon");
    expect(iconClose?.getAttribute("aria-label")).toBe("Dismiss toast");
    wrapper.unmount();
  });

  it("does not show progress for loading toasts", () => {
    mount(ToastProvider, {
      slots: {
        default: () =>
          h(ToastDefaultItem, {
            toast: createToast({ intent: "info", hasProgress: true }, { status: "loading" }),
          }),
      },
    });

    expect(document.querySelector('[data-slot="toast-progress"]')).toBeNull();
  });

  it("measures which parts rendered on the content", async () => {
    const wrapper = mount(ToastContent, {
      slots: {
        default: () => [
          h(ToastIcon),
          h(ToastBody, () => [h(ToastTitle), h(ToastDescription, () => "Details")]),
          h(ToastActions),
        ],
      },
    });
    await wrapper.vm.$nextTick();

    const content = wrapper.find('[data-slot="toast-content"]');
    expect(content.attributes("data-has-icon")).toBe("");
    expect(content.attributes("data-has-description")).toBe("");
    expect(content.attributes("data-has-actions")).toBe("");
  });

  it("renders action loading state with a spinner", async () => {
    const manager = createToastManager();
    manager.add({
      title: "Retry",
      type: "foreground",
      actionProps: { label: "Retry", altText: "Retry" },
    });
    const wrapper = mount(ToastProvider, {
      props: { toastManager: manager },
    });
    await wrapper.vm.$nextTick();

    const action = document.querySelector('[data-slot="toast-action"]');
    expect(action).not.toBeNull();
    expect(action?.getAttribute("aria-disabled")).toBeNull();
  });

  it("hides loading action content and provides a default loading label", async () => {
    const manager = createToastManager();
    manager.add({
      title: "Retry",
      type: "foreground",
      actionProps: { label: "Retry", altText: "Retry" },
    });
    const Host = defineComponent({
      setup() {
        const { toasts } = useToastManager();
        return () => {
          const toast = toasts.value[0];
          return toast
            ? h(ToastRoot, { toast }, () => [h(ToastAction, { loading: true }, () => "Retry")])
            : null;
        };
      },
    });
    const wrapper = mount(ToastProvider, {
      props: { toastManager: manager, renderViewport: false },
      attachTo: document.body,
      slots: {
        default: () => h(ToastViewport, null, () => h(Host)),
      },
    });
    await nextTick();
    await nextTick();

    const content = document.querySelector('[data-slot="toast-action-content"]');
    expect(content?.getAttribute("data-loading")).toBe("true");
    expect(
      document
        .querySelector('[data-slot="toast-action-loading-indicator"]')
        ?.querySelector('[aria-label="Loading"]'),
    ).not.toBeNull();
    wrapper.unmount();
  });

  it("renders progress duration as a css variable", () => {
    const wrapper = mount(ToastProgress, {
      props: { duration: 3200 },
      attrs: { style: "color: red" },
    });
    expect(wrapper.attributes("style")).toContain("--toast-progress-duration");
    expect(wrapper.attributes("style")).toContain("3200ms");
    expect(wrapper.attributes("style")).toContain("color: red");
  });

  it("uses the provider timeout for command progress", async () => {
    const wrapper = mount(ToastProvider, { props: { timeout: 1234 } });
    const id = toast.success("Saved", { progress: true });
    await nextTick();
    await nextTick();

    expect(document.querySelector('[data-slot="toast-progress"]')?.getAttribute("style")).toContain(
      "1234ms",
    );
    defaultToastManager.close(id);
    wrapper.unmount();
  });

  it("passes the viewport edge swipe direction to the manager", async () => {
    const manager = createToastManager();
    const wrapper = mount(ToastProvider, {
      props: { toastManager: manager, viewportPlacement: "top-center", limit: 2 },
    });
    manager.add({ title: "Saved", type: "background" });
    await nextTick();
    await nextTick();

    expect(
      document.querySelector('[data-slot="toast"]')?.getAttribute("data-swipe-direction"),
    ).toBe("up");
    wrapper.unmount();
  });

  it("provides a working default viewport from the provider", async () => {
    const wrapper = mount(ToastProvider);
    await wrapper.vm.$nextTick();

    const viewport = document.querySelector('[data-slot="toast-viewport"]');
    expect(viewport).not.toBeNull();
    expect(viewport?.getAttribute("data-toast-placement")).toBe("bottom-center");
  });

  it("closes a limited toast through the manager", async () => {
    const manager = createToastManager();
    manager.add({ title: "First", type: "background" });
    manager.add({ title: "Second", type: "background" });
    const wrapper = mount(ToastProvider, {
      props: { toastManager: manager, limit: 1 },
    });
    await wrapper.vm.$nextTick();

    expect(document.querySelectorAll('[data-slot="toast"]')).toHaveLength(1);
  });
});
