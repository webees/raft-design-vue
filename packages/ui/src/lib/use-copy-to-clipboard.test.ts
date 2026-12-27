import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useCopyToClipboard } from "./use-copy-to-clipboard";

function setClipboard(value: unknown) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value,
  });
}

function setExecCommand(value: unknown) {
  Object.defineProperty(document, "execCommand", {
    configurable: true,
    value,
  });
}

function setup(options?: { timeout?: number }) {
  let api: ReturnType<typeof useCopyToClipboard> | undefined;
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useCopyToClipboard(options);
        return () => h("div");
      },
    }),
  );
  return {
    get api() {
      if (!api) throw new Error("composable was not initialized");
      return api;
    },
    wrapper,
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  setClipboard(undefined);
  setExecCommand(undefined);
});

describe("useCopyToClipboard", () => {
  it("reports success only after the clipboard accepts the text and clears after the timeout", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const { api } = setup({ timeout: 100 });

    await api.copyText("hello");
    expect(writeText).toHaveBeenCalledWith("hello");
    expect(api.copied.value).toBe(true);

    vi.advanceTimersByTime(99);
    expect(api.copied.value).toBe(true);
    vi.advanceTimersByTime(1);
    expect(api.copied.value).toBe(false);
  });

  it("falls back to the synchronous copy command when the clipboard is unavailable", async () => {
    const execCommand = vi.fn().mockReturnValue(true);
    setClipboard(undefined);
    setExecCommand(execCommand);
    const { api } = setup();

    await api.copyText("fallback");
    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(api.copied.value).toBe(true);
  });

  it("falls back after a rejected clipboard write and surfaces a failed copy", async () => {
    const execCommand = vi.fn().mockReturnValue(false);
    setClipboard({
      writeText: vi.fn().mockRejectedValue(new Error("denied")),
    });
    setExecCommand(execCommand);
    const { api } = setup();

    await expect(api.copyText("denied")).rejects.toThrow("copy_failed");
    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(api.copied.value).toBe(false);
  });

  it("treats an exception from the legacy copy command as a failure", async () => {
    setClipboard(undefined);
    setExecCommand(() => {
      throw new Error("blocked");
    });
    const { api } = setup();

    await expect(api.copyText("blocked")).rejects.toThrow("copy_failed");
    expect(api.copied.value).toBe(false);
  });

  it("clears the copied state on reset", async () => {
    vi.useFakeTimers();
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    const { api } = setup();

    await api.copyText("first");
    api.reset();
    expect(api.copied.value).toBe(false);
    vi.advanceTimersByTime(5000);
    expect(api.copied.value).toBe(false);
  });

  it("does not mark copied after unmount when a pending write resolves", async () => {
    let resolveWrite: (() => void) | undefined;
    setClipboard({
      writeText: vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveWrite = resolve;
          }),
      ),
    });
    const { api, wrapper } = setup();

    const pending = api.copyText("late");
    wrapper.unmount();
    resolveWrite?.();
    await pending;
    expect(api.copied.value).toBe(false);
  });
});
