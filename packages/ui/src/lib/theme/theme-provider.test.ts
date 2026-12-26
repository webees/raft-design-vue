import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ThemeProvider } from "./theme-provider";
import { useTheme } from "./use-theme";

const Probe = defineComponent({
  setup() {
    const theme = useTheme();
    return () => h("output", `${theme.mode}:${theme.resolvedMode}`);
  },
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ThemeProvider", () => {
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
});
