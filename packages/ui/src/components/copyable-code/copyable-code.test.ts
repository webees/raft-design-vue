import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import CopyableCode from "./CopyableCode.vue";
import CopyableCodeAction from "./CopyableCodeAction.vue";
import CopyableCodeRoot from "./CopyableCodeRoot.vue";

let restoreClipboard: (() => void) | undefined;
let restoreExecCommand: (() => void) | undefined;

function setClipboard(clipboard: unknown) {
  const previous = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: clipboard,
  });
  restoreClipboard = () => {
    if (previous) Object.defineProperty(navigator, "clipboard", previous);
    else Reflect.deleteProperty(navigator, "clipboard");
  };
}

function setExecCommand(result: boolean) {
  const previous = document.execCommand;
  document.execCommand = vi.fn(() => result) as typeof document.execCommand;
  restoreExecCommand = () => {
    document.execCommand = previous;
  };
}

function mountComposed() {
  return mount({
    components: { CopyableCodeRoot, CopyableCode },
    template: `
      <CopyableCodeRoot size="sm">
        <CopyableCode>bun install</CopyableCode>
      </CopyableCodeRoot>
    `,
  });
}

describe("CopyableCode", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    restoreClipboard?.();
    restoreExecCommand?.();
    restoreClipboard = undefined;
    restoreExecCommand = undefined;
  });

  it("composes root and code", () => {
    const wrapper = mountComposed();
    expect(wrapper.attributes("data-slot")).toBe("copyable-code-root");
    expect(wrapper.attributes("data-size")).toBe("sm");
    expect(wrapper.find("[data-slot=copyable-code]").text()).toBe("bun install");
  });

  it("merges caller classes and preserves attribute overrides on every part", () => {
    const wrapper = mount({
      components: { CopyableCodeRoot, CopyableCode, CopyableCodeAction },
      template: `
        <CopyableCodeRoot
          class="custom-root"
          data-slot="custom-root"
          data-size="custom"
        >
          <CopyableCode
            truncate
            class="custom-code"
            data-slot="custom-code"
            data-truncate="custom"
          >
            bun install
          </CopyableCode>
          <CopyableCodeAction
            class="custom-action"
            button-class-name="custom-button"
            aria-label="Copy login command"
            type="submit"
            data-slot="custom-button"
          />
        </CopyableCodeRoot>
      `,
    });

    const root = wrapper.get(".custom-root");
    expect(root.classes()).toContain("group/copyable-code");
    expect(root.attributes()).toMatchObject({
      "data-slot": "custom-root",
      "data-size": "custom",
    });

    const code = wrapper.get("code");
    expect(code.classes()).toContain("custom-code");
    expect(code.attributes()).toMatchObject({
      "data-slot": "custom-code",
      "data-truncate": "custom",
    });
    expect(code.get("[data-slot=copyable-code-inner]").classes()).toContain("overflow-x-auto");

    expect(wrapper.get("[data-slot=copyable-code-action]").classes()).toContain("custom-action");
    const button = wrapper.get("button");
    expect(button.classes()).toContain("custom-button");
    expect(button.attributes()).toMatchObject({
      "aria-label": "Copy login command",
      "aria-live": "polite",
      "data-slot": "custom-button",
      type: "submit",
    });
  });

  it("copies the code and reports the copied state", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });

    const wrapper = mount({
      components: { CopyableCodeRoot, CopyableCode, CopyableCodeAction },
      template: `
        <CopyableCodeRoot>
          <CopyableCode>bun install</CopyableCode>
          <CopyableCodeAction />
        </CopyableCodeRoot>
      `,
    });

    await wrapper.find("[data-slot=copyable-code-action] button").trigger("click");
    await flushPromises();

    expect(writeText).toHaveBeenCalledWith("bun install");
    expect(wrapper.find("[data-slot=copyable-code-root]").attributes("data-state")).toBe("copied");
  });

  it("falls back to execCommand when the Clipboard API rejects", async () => {
    const writeText = vi.fn().mockRejectedValue(new DOMException("denied"));
    setClipboard({ writeText });
    setExecCommand(true);

    const onCopy = vi.fn();
    const onError = vi.fn();
    const wrapper = mount(
      defineComponent({
        components: { CopyableCodeRoot, CopyableCode, CopyableCodeAction },
        setup: () => ({ onCopy, onError }),
        template: `
          <CopyableCodeRoot @copy="onCopy" @error="onError">
            <CopyableCode>bun install</CopyableCode>
            <CopyableCodeAction />
          </CopyableCodeRoot>
        `,
      }),
    );

    await wrapper.get("button").trigger("click");
    await flushPromises();

    expect(writeText).toHaveBeenCalledWith("bun install");
    expect(document.execCommand).toHaveBeenCalledWith("copy");
    expect(onCopy).toHaveBeenCalledWith("bun install");
    expect(onError).not.toHaveBeenCalled();
    expect(wrapper.get("[data-slot=copyable-code-root]").attributes("data-state")).toBe("copied");
    expect(document.body.querySelector("textarea")).toBeNull();
  });

  it("reports a failed copy without claiming success", async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new DOMException("denied")) });
    setExecCommand(false);

    const onCopy = vi.fn();
    const onError = vi.fn();
    const wrapper = mount(
      defineComponent({
        components: { CopyableCodeRoot, CopyableCode, CopyableCodeAction },
        setup: () => ({ onCopy, onError }),
        template: `
          <CopyableCodeRoot @copy="onCopy" @error="onError">
            <CopyableCode>bun install</CopyableCode>
            <CopyableCodeAction />
          </CopyableCodeRoot>
        `,
      }),
    );

    await wrapper.get("button").trigger("click");
    await flushPromises();

    expect(onError).toHaveBeenCalledOnce();
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error);
    expect(onCopy).not.toHaveBeenCalled();
    expect(wrapper.get("[data-slot=copyable-code-root]").attributes("data-state")).toBe("idle");
  });
});
