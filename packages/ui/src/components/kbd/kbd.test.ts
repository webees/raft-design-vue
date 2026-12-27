import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { detectKeyboardPlatform, resetDetectedPlatform } from "../../lib/use-platform";
import Kbd from "./Kbd.vue";
import KbdShortcut from "./KbdShortcut.vue";
import { resolveKbdKeys } from "./kbd-keys";
import { KbdGroup } from "./parts";

const classes = (element: Element) => (element.getAttribute("class") ?? "").split(/\s+/);

afterEach(() => {
  vi.restoreAllMocks();
  resetDetectedPlatform();
});

describe("Kbd", () => {
  it("renders the native kbd defaults with the sm recipe", () => {
    const wrapper = mount(Kbd);
    const root = wrapper.element;
    expect(root.tagName).toBe("KBD");
    expect(root.getAttribute("data-slot")).toBe("kbd");
    expect(root.hasAttribute("data-size")).toBe(false);
    expect(classes(root)).toEqual(
      expect.arrayContaining([
        "pointer-events-none",
        "inline-flex",
        "font-mono",
        "inset-ring",
        "min-w-4",
        "px-1",
        "rounded-[3px]",
        "text-mono-meta",
        "text-foreground-hint",
      ]),
    );
  });

  it("switches to the md recipe and lets callers override classes and data-slot", () => {
    const wrapper = mount(Kbd, {
      props: { size: "md" },
      attrs: { class: "rounded-none px-0", "data-slot": "custom-kbd" },
    });
    const root = wrapper.element;
    expect(root.getAttribute("data-slot")).toBe("custom-kbd");
    expect(classes(root)).toEqual(
      expect.arrayContaining(["h-6", "min-w-6", "bg-fill-muted", "rounded-none", "px-0"]),
    );
    expect(classes(root)).not.toContain("rounded-sticker");
    expect(classes(root)).not.toContain("px-1.5");
  });

  it("forwards KbdGroup attributes and allows data-slot overrides", () => {
    const wrapper = mount(KbdGroup, {
      slots: { default: "Ctrl K" },
      attrs: { class: "custom-gap", "data-slot": "custom-group", "aria-label": "Keys" },
    });
    const root = wrapper.element;
    expect(root.tagName).toBe("SPAN");
    expect(root.getAttribute("data-slot")).toBe("custom-group");
    expect(root.getAttribute("aria-label")).toBe("Keys");
    expect(root.textContent).toBe("Ctrl K");
    expect(classes(root)).toEqual(
      expect.arrayContaining(["inline-flex", "items-center", "gap-1", "custom-gap"]),
    );
  });
});

describe("resolveKbdKeys", () => {
  it("draws modifiers in the platform's order, whatever order written", () => {
    expect(resolveKbdKeys(["shift", "mod", "alt"], "mac").map((key) => key.label)).toEqual([
      "Option",
      "Shift",
      "Command",
    ]);
    expect(resolveKbdKeys(["shift", "mod", "alt"], "other").map((key) => key.label)).toEqual([
      "Control",
      "Alt",
      "Shift",
    ]);
  });

  it("keeps other keys in written order after the modifiers", () => {
    expect(resolveKbdKeys(["k", "mod", "enter"], "mac").map((key) => key.name)).toEqual([
      "mod",
      "k",
      "enter",
    ]);
  });

  it("draws one key once when two names mean the same modifier", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveKbdKeys(["ctrl", "control"], "other")).toHaveLength(1);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it("uses spoken names for punctuation", () => {
    expect(resolveKbdKeys(["/"], "mac")[0]?.label).toBe("Slash");
    expect(resolveKbdKeys(["?"], "other")[0]?.label).toBe("Question Mark");
    expect(resolveKbdKeys(["&"], "other")[0]?.label).toBe("Ampersand");
  });

  it("draws single letters as capitals and keeps function keys", () => {
    expect(resolveKbdKeys(["k", "F5"], "other").map((key) => key.text)).toEqual(["K", "F5"]);
  });
});

describe("KbdShortcut", () => {
  it("renders the caps and a spoken label", () => {
    const wrapper = mount(KbdShortcut, {
      props: { keys: ["mod", "shift", "k"], platform: "mac" },
    });
    expect(wrapper.find("[data-slot=kbd-shortcut]").attributes("data-platform")).toBe("mac");
    expect(wrapper.findAll("[data-slot=kbd]")).toHaveLength(3);
    expect(wrapper.find("[data-slot=kbd-shortcut-label]").text()).toBe("Shift Command K");
  });

  it("lets the label override the spoken summary", () => {
    const wrapper = mount(KbdShortcut, {
      props: { keys: ["mod", "enter"], platform: "other", label: "Send message" },
    });
    expect(wrapper.find("[data-slot=kbd-shortcut-label]").text()).toBe("Send message");
  });

  it("keeps the label text free of template whitespace", () => {
    const wrapper = mount(KbdShortcut, {
      props: { keys: ["mod", "shift", "enter"], platform: "mac" },
    });
    const label = wrapper.find("[data-slot=kbd-shortcut-label]").element;
    expect(label.textContent).toBe("Shift Command Return");
  });

  it("applies the shortcut size and icon-cap recipe", () => {
    const wrapper = mount(KbdShortcut, {
      props: { keys: ["up"], platform: "mac" },
    });
    const cap = wrapper.find("[data-slot=kbd]");
    expect(cap.attributes("data-glyph")).toBe("icon");
    expect(classes(cap.element)).toEqual(
      expect.arrayContaining(["h-4", "px-1", "data-[glyph=icon]:px-0"]),
    );
    expect(classes(wrapper.find("[data-slot=kbd-icon]").element)).toEqual(
      expect.arrayContaining(["block", "shrink-0"]),
    );

    const md = mount(KbdShortcut, {
      props: { keys: ["up"], platform: "mac", size: "md" },
    });
    const mdCap = md.find("[data-slot=kbd]");
    expect(classes(mdCap.element)).toEqual(
      expect.arrayContaining(["h-6", "px-1.5", "data-[glyph=icon]:px-0"]),
    );
    expect(classes(mdCap.element)).not.toContain("h-4");
  });

  it("allows callers to override root attributes and append classes", () => {
    const wrapper = mount(KbdShortcut, {
      props: { keys: ["mod", "k"], platform: "mac" },
      attrs: {
        class: "custom-shortcut",
        "data-slot": "custom-shortcut-slot",
        "data-platform": "other",
        "aria-label": "Command K",
      },
    });
    const root = wrapper.element;
    expect(root.getAttribute("data-slot")).toBe("custom-shortcut-slot");
    expect(root.getAttribute("data-platform")).toBe("other");
    expect(root.getAttribute("aria-label")).toBe("Command K");
    expect(classes(root)).toEqual(
      expect.arrayContaining(["inline-flex", "shrink-0", "items-center", "custom-shortcut"]),
    );
  });

  it("reacts to keys, platform, size and label updates", async () => {
    const wrapper = mount(KbdShortcut, {
      props: { keys: ["mod", "k"], platform: "mac" },
    });
    expect(wrapper.find("[data-slot=kbd-shortcut-label]").element.textContent).toBe("Command K");

    await wrapper.setProps({
      keys: ["shift", "enter"],
      platform: "other",
      size: "md",
      label: "发送",
    });
    expect(wrapper.find("[data-slot=kbd-shortcut-label]").element.textContent).toBe("发送");
    expect(wrapper.findAll("[data-slot=kbd]")).toHaveLength(2);
    expect(classes(wrapper.find("[data-slot=kbd]").element)).toContain("h-6");
    expect(wrapper.find("[data-slot=kbd-text]").element.textContent).toBe("Shift");
  });
});

describe("detectKeyboardPlatform", () => {
  it("prefers Client Hints, then navigator.platform", () => {
    resetDetectedPlatform();
    expect(
      detectKeyboardPlatform({ platform: "Win32", userAgentData: { platform: "macOS" } }),
    ).toBe("mac");
    expect(detectKeyboardPlatform({ platform: "MacIntel" })).toBe("mac");
    expect(detectKeyboardPlatform({ platform: "Linux x86_64" })).toBe("other");
  });

  it("uses the detected client platform when KbdShortcut has no platform prop", async () => {
    vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    const wrapper = mount(KbdShortcut, { props: { keys: ["mod", "k"] } });
    await nextTick();

    expect(wrapper.attributes("data-platform")).toBe("mac");
    expect(wrapper.find("[data-slot=kbd-shortcut-label]").element.textContent).toBe("Command K");
  });
});

describe("key aliases and edge cases", () => {
  it("resolves case-insensitive KeyboardEvent.key names and aliases", () => {
    expect(
      resolveKbdKeys(["Control", "Shift", "ArrowUp"], "mac").map((key) => key.icon ?? key.text),
    ).toEqual(["chevron-up", "arrow-big-up", "arrow-up"]);
    expect(resolveKbdKeys(["return", "esc", "del"], "other").map((key) => key.label)).toEqual([
      "Enter",
      "Escape",
      "Delete",
    ]);
    expect(
      resolveKbdKeys(["meta", "shift", "s"], "other").map((key) => key.text ?? key.icon),
    ).toEqual(["Shift", "Win", "S"]);
    expect(
      resolveKbdKeys(["mod", "meta", "d"], "other").map((key) => key.text ?? key.icon),
    ).toEqual(["Ctrl", "Win", "D"]);
  });

  it("only uppercases ASCII letters and draws non-ASCII keys as written", () => {
    expect(resolveKbdKeys(["k", "ß", "é"], "other").map((key) => key.text)).toEqual([
      "K",
      "ß",
      "é",
    ]);
    expect(resolveKbdKeys(["f5", "F12"], "mac").map((key) => key.text)).toEqual(["F5", "F12"]);
  });

  it("skips empty names and deduplicates platform-equivalent modifiers with warnings", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveKbdKeys(["mod", "", "j"], "mac").map((key) => key.name)).toEqual(["mod", "j"]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("empty key name"));

    warn.mockClear();
    expect(resolveKbdKeys(["mod", "ctrl", "y"], "other").map((key) => key.name)).toEqual([
      "mod",
      "y",
    ]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("same key"));

    warn.mockClear();
    expect(resolveKbdKeys(["mod", "ctrl", "y"], "mac")).toHaveLength(3);
    expect(warn).not.toHaveBeenCalled();
  });
});
