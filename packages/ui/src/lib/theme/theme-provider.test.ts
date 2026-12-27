import { mount } from "@vue/test-utils";
import { useDirection } from "reka-ui";
import { defineComponent, h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ThemeProvider } from "./theme-provider";
import { useTheme } from "./use-theme";

const Probe = defineComponent({
  setup() {
    const theme = useTheme();
    return () =>
      h(
        "output",
        { onClick: () => theme.setMode("system") },
        `${theme.mode}:${theme.resolvedMode}`,
      );
  },
});

const DirectionProbe = defineComponent({
  setup() {
    const direction = useDirection();
    return () => h("output", direction.value);
  },
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ThemeProvider", () => {
  it("provides the configured text direction to Reka primitives", () => {
    const wrapper = mount(ThemeProvider, {
      props: { dir: "rtl", syncDom: false },
      slots: { default: () => h(DirectionProbe) },
    });

    expect(wrapper.find("output").text()).toBe("rtl");
    wrapper.unmount();
  });

  it("falls back instead of crashing when localStorage is unavailable", () => {
    vi.spyOn(window.localStorage, "getItem").mockImplementation(() => {
      throw new DOMException("Storage is disabled", "SecurityError");
    });
    const wrapper = mount(ThemeProvider, {
      props: { defaultMode: "dark", storageKey: "theme", syncDom: false },
      slots: { default: () => h(Probe) },
    });

    expect(wrapper.find("output").text()).toBe("dark:dark");
    wrapper.unmount();
  });

  it("reads, validates, persists and defaults stored modes", async () => {
    window.localStorage.setItem("theme-mode", "dark");
    const first = mount(ThemeProvider, {
      props: { storageKey: "theme-mode", syncDom: false },
      slots: { default: () => h(Probe) },
    });
    expect(first.find("output").text()).toBe("dark:dark");
    await first.find("output").trigger("click");
    await nextTick();
    expect(first.find("output").text()).toBe("system:light");
    expect(window.localStorage.getItem("theme-mode")).toBe("system");
    first.unmount();

    window.localStorage.setItem("theme-mode", "invalid");
    const invalid = mount(ThemeProvider, {
      props: { storageKey: "theme-mode", defaultMode: "dark", syncDom: false },
      slots: { default: () => h(Probe) },
    });
    expect(invalid.find("output").text()).toBe("dark:dark");
    invalid.unmount();

    const noKey = mount(ThemeProvider, {
      props: { defaultMode: "light", syncDom: false },
      slots: { default: () => h(Probe) },
    });
    expect(noKey.find("output").text()).toBe("light:light");
    noKey.unmount();
    window.localStorage.removeItem("theme-mode");
  });

  it("handles unavailable storage on write and missing matchMedia", async () => {
    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, "matchMedia", { configurable: true, value: undefined });
    const wrapper = mount(ThemeProvider, {
      props: { storageKey: "theme-mode", defaultMode: "system", syncDom: false },
      slots: { default: () => h(Probe) },
    });
    expect(wrapper.find("output").text()).toBe("system:light");
    await wrapper.find("output").trigger("click");
    await nextTick();
    expect(wrapper.find("output").text()).toBe("system:light");
    wrapper.unmount();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it("tracks prefers-color-scheme changes and removes the listener", () => {
    const listeners = new Map<string, Set<() => void>>();
    let matches = false;
    const media = {
      get matches() {
        return matches;
      },
      addEventListener: (_type: string, listener: () => void) => {
        listeners.set("change", new Set([listener]));
      },
      removeEventListener: (_type: string, listener: () => void) => {
        listeners.get("change")?.delete(listener);
      },
    } as unknown as MediaQueryList;
    Object.defineProperty(window, "matchMedia", { configurable: true, value: () => media });
    const wrapper = mount(ThemeProvider, {
      props: { defaultMode: "system", syncDom: false },
      slots: { default: () => h(Probe) },
    });
    expect(wrapper.find("output").text()).toBe("system:light");
    matches = true;
    for (const listener of listeners.get("change") ?? []) listener();
    return nextTick().then(() => {
      expect(wrapper.find("output").text()).toBe("system:dark");
      wrapper.unmount();
      expect(listeners.get("change")?.size ?? 0).toBe(0);
      Object.defineProperty(window, "matchMedia", { configurable: true, value: undefined });
    });
  });

  it("reports controlled mode changes and syncs the document only when asked", async () => {
    const onModeChange = vi.fn();
    const wrapper = mount(ThemeProvider, {
      props: { mode: "dark", onModeChange, syncDom: true },
      slots: { default: () => h(Probe) },
    });
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    await wrapper.find("output").trigger("click");
    expect(onModeChange).toHaveBeenCalledWith("system");
    expect(wrapper.find("output").text()).toBe("dark:dark");

    await wrapper.setProps({ mode: "light", syncDom: false });
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(wrapper.find("output").text()).toBe("light:light");
    wrapper.unmount();
  });
});
