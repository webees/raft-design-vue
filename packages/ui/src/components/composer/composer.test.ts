import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import Composer from "./Composer.vue";
import { ComposerAttachment as CommentAttachmentPart } from "./composer-attachment-parts";
import ComposerAttachmentRemove from "./ComposerAttachmentRemove.vue";
import ComposerDropOverlay from "./ComposerDropOverlay.vue";
import ComposerDropOverlayPrompt from "./ComposerDropOverlayPrompt.vue";
import ComposerIconButton from "./ComposerIconButton.vue";
import ComposerInput from "./ComposerInput.vue";
import ComposerSubmit from "./ComposerSubmit.vue";
import ComposerSuggestionList from "./ComposerSuggestionList.vue";
import ComposerAttachmentsScrollArea from "./ComposerAttachmentsScrollArea.vue";
import { ComposerToolbar } from "./composer-parts";
import { useComposerSuggestions } from "./use-composer-suggestions";
import ScrollArea from "../scroll-area/ScrollArea.vue";

describe("Composer", () => {
  it("renders the input, toolbar and submit", async () => {
    const wrapper = mount({
      components: { Composer, ComposerInput, ComposerSubmit, ComposerToolbar },
      template: `
        <Composer>
          <ComposerInput placeholder="Write a message" />
          <ComposerToolbar>
            <ComposerSubmit>Send</ComposerSubmit>
          </ComposerToolbar>
        </Composer>
      `,
    });
    await nextTick();

    expect(wrapper.find('[data-slot="composer-input"]').exists()).toBe(true);
    expect(wrapper.find("textarea").attributes("placeholder")).toBe("Write a message");
    expect(wrapper.find('[data-slot="composer-submit"]').text()).toBe("Send");
  });

  it("renders an attachment with its remove button", async () => {
    const wrapper = mount({
      components: {
        ComposerAttachment: CommentAttachmentPart,
        ComposerAttachmentRemove,
      },
      template: `
        <ComposerAttachment>
          <span>report.pdf</span>
          <ComposerAttachmentRemove aria-label="Remove" />
        </ComposerAttachment>
      `,
    });

    expect(wrapper.find('[data-slot="composer-attachment"]').exists()).toBe(true);
    expect(wrapper.find('[data-slot="composer-attachment-remove"]').attributes("type")).toBe(
      "button",
    );
    const overridden = mount(ComposerAttachmentRemove, {
      attrs: { type: "submit", "data-slot": "custom-remove" },
    });
    expect(overridden.attributes("type")).toBe("submit");
    expect(overridden.attributes("data-slot")).toBe("custom-remove");
  });

  it("uses the composer icon size and lets callers override button attributes", () => {
    const wrapper = mount({
      components: { ComposerIconButton },
      template: `<ComposerIconButton type="submit" data-slot="custom-icon">Attach</ComposerIconButton>`,
    });
    const button = wrapper.find("button");
    expect(button.attributes("type")).toBe("submit");
    expect(button.attributes("data-slot")).toBe("custom-icon");
    expect(button.classes()).toContain("after:-inset-[calc(--spacing(1.5)+1.5px)]");
  });

  it("renders a drop prompt as a label without nesting a second overlay", async () => {
    const wrapper = mount({
      components: { ComposerDropOverlay, ComposerDropOverlayPrompt },
      template: `
        <ComposerDropOverlay>
          <ComposerDropOverlayPrompt class="custom" aria-live="polite">
            Drop files to attach
          </ComposerDropOverlayPrompt>
        </ComposerDropOverlay>
      `,
    });
    await nextTick();

    expect(wrapper.findAll('[data-slot="composer-drop-overlay"]')).toHaveLength(1);
    const label = wrapper.find('[data-slot="composer-drop-overlay-label"]');
    expect(label.exists()).toBe(true);
    expect(label.classes()).toContain("custom");
    expect(label.attributes("aria-live")).toBe("polite");
    expect(label.findAll("svg")).toHaveLength(3);
  });

  it("keeps focus in the composer when the suggestion popup mounts", async () => {
    const textarea = document.createElement("textarea");
    document.body.appendChild(textarea);
    textarea.focus();
    const wrapper = mount(ComposerSuggestionList, {
      attachTo: document.body,
      slots: { default: () => "Ada" },
    });
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(document.activeElement).toBe(textarea);
    expect(
      document.querySelector('[data-slot="composer-suggestion-popup"]')?.getAttribute("role"),
    ).toBe("presentation");
    wrapper.unmount();
    textarea.remove();
  });

  it("checks reduced motion on the viewport window", async () => {
    const wrapper = mount(ComposerAttachmentsScrollArea, {
      attachTo: document.body,
      slots: { default: () => "report.pdf" },
    });
    wrapper.findComponent(ScrollArea).vm.$emit("edge-change", {
      top: true,
      bottom: true,
      left: false,
      right: true,
    });
    await nextTick();

    const node = wrapper.find('[data-slot="composer-attachments-viewport"]').element as HTMLElement;
    const ownerDocument = node.ownerDocument;
    const media = vi.fn(() => ({ matches: true }) as MediaQueryList);
    Object.defineProperty(node, "ownerDocument", {
      configurable: true,
      value: { defaultView: { matchMedia: media } },
    });
    Object.defineProperty(node, "clientWidth", { configurable: true, value: 100 });
    Object.defineProperty(node, "scrollLeft", { configurable: true, writable: true, value: 0 });
    const scrollTo = vi.fn();
    Object.defineProperty(node, "scrollTo", { configurable: true, value: scrollTo });

    await wrapper.find('button[aria-label="Scroll attachments left"]').trigger("click");

    expect(media).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
    expect(scrollTo).toHaveBeenCalledWith({ left: -100, behavior: "auto" });
    Object.defineProperty(node, "ownerDocument", { configurable: true, value: ownerDocument });
    wrapper.unmount();
  });

  it("pages in both directions, handles missing motion queries and custom slot content", async () => {
    const wrapper = mount(ComposerAttachmentsScrollArea, {
      attachTo: document.body,
      props: { class: "custom-scroll-root" },
      attrs: { "data-testid": "scroll-root" },
      slots: {
        default: () => "report.pdf",
        prev: () => "Prev",
        next: () => "Next",
      },
    });
    wrapper.findComponent(ScrollArea).vm.$emit("edge-change", {
      top: true,
      bottom: true,
      left: true,
      right: false,
    });
    await nextTick();
    expect(wrapper.attributes("data-testid")).toBe("scroll-root");
    expect(wrapper.classes()).toContain("custom-scroll-root");
    const next = wrapper.find('button[aria-label="Scroll attachments right"]');
    expect(next.text()).toBe("Next");

    const node = wrapper.find('[data-slot="composer-attachments-viewport"]').element as HTMLElement;
    const ownerDocument = node.ownerDocument;
    Object.defineProperty(node, "ownerDocument", {
      configurable: true,
      value: { defaultView: {} },
    });
    Object.defineProperty(node, "clientWidth", { configurable: true, value: 0 });
    const scrollTo = vi.fn();
    Object.defineProperty(node, "scrollTo", { configurable: true, value: scrollTo });
    await next.trigger("click");
    expect(scrollTo).not.toHaveBeenCalled();

    Object.defineProperty(node, "clientWidth", { configurable: true, value: 120 });
    Object.defineProperty(node, "scrollLeft", { configurable: true, writable: true, value: 130 });
    await next.trigger("click");
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 240, behavior: "smooth" });

    wrapper.findComponent(ScrollArea).vm.$emit("edge-change", {
      top: true,
      bottom: true,
      left: false,
      right: false,
    });
    await nextTick();
    const prev = wrapper.find('button[aria-label="Scroll attachments left"]');
    expect(prev.text()).toBe("Prev");
    await prev.trigger("click");
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 0, behavior: "smooth" });
    Object.defineProperty(node, "ownerDocument", { configurable: true, value: ownerDocument });
    wrapper.unmount();
  });

  it("detects a trigger, highlights items and selects one", async () => {
    const value = { current: "Hi @" };
    const suggestions = useComposerSuggestions({
      value: () => value.current,
      onValueChange: (next) => {
        value.current = next;
      },
      detectTrigger: (text) => {
        const at = text.lastIndexOf("@");
        return at < 0 ? null : { marker: "@", query: text.slice(at + 1), start: at };
      },
      getItems: () => [
        { id: "ada", label: "ada" },
        { id: "lin", label: "lin" },
      ],
      getItemText: (item) => `@${item.label}`,
    });

    const input = document.createElement("textarea");
    input.value = "Hi @";
    input.selectionStart = input.value.length;
    const inputProps = suggestions.getInputProps();
    (inputProps.onInput as (event: Event) => void)({
      currentTarget: input,
    } as unknown as Event);
    expect(suggestions.items.value).toHaveLength(2);

    const keydown = inputProps.onKeydown as (event: KeyboardEvent) => void;
    keydown({ key: "ArrowDown", preventDefault() {} } as KeyboardEvent);
    expect(suggestions.highlightedIndex.value).toBe(1);
    suggestions.select(suggestions.items.value[1]!);

    expect(value.current).toBe("Hi @lin");
  });

  it("keeps caller handler arrays when merging suggestion props", () => {
    const value = { current: "Hi @" };
    const suggestions = useComposerSuggestions({
      value: () => value.current,
      onValueChange: (next) => {
        value.current = next;
      },
      detectTrigger: (text) => {
        const at = text.lastIndexOf("@");
        return at < 0 ? null : { marker: "@", query: text.slice(at + 1), start: at };
      },
      getItems: () => [{ id: "ada", label: "ada" }],
      getItemText: (item) => `@${item.label}`,
    });
    const first = vi.fn();
    const second = vi.fn();
    const textarea = document.createElement("textarea");
    textarea.value = "Hi @";
    textarea.selectionStart = textarea.value.length;
    const inputProps = suggestions.getInputProps({ onInput: [first, second] });
    (inputProps.onInput as (event: Event) => void)({ currentTarget: textarea } as unknown as Event);

    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
    expect(suggestions.items.value).toHaveLength(1);
  });
});
