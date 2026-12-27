import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

import {
  useComposerSuggestions,
  type ComposerSuggestionTriggerMatch,
} from "./use-composer-suggestions";

type Item = { id: string; label: string; disabled?: boolean };

const ITEMS: readonly Item[] = [
  { id: "ada", label: "ada" },
  { id: "lin", label: "lin", disabled: true },
  { id: "may", label: "may" },
];

const detect = (text: string): ComposerSuggestionTriggerMatch | null => {
  const at = text.lastIndexOf("@");
  return at < 0 ? null : { marker: "@", query: text.slice(at + 1), start: at };
};

function setup({
  initial = "",
  items = ITEMS,
}: {
  initial?: string;
  items?: readonly Item[];
} = {}) {
  const value = { current: initial };
  const onValueChange = vi.fn((next: string) => {
    value.current = next;
  });
  const suggestions = useComposerSuggestions<Item>({
    value: () => value.current,
    onValueChange,
    detectTrigger: detect,
    getItems: () => items,
    getItemText: (item) => `@${item.label}`,
    isItemDisabled: (item) => Boolean(item.disabled),
  });
  return { value, onValueChange, suggestions };
}

const key = (name: string, init: Partial<KeyboardEvent> = {}) =>
  ({
    key: name,
    shiftKey: false,
    isComposing: false,
    preventDefault: vi.fn(),
    ...init,
  }) as unknown as KeyboardEvent;

const inputEvent = (textarea: HTMLTextAreaElement, init: Partial<HTMLTextAreaElement> = {}) => {
  Object.assign(textarea, init);
  return { currentTarget: textarea } as unknown as Event;
};

describe("useComposerSuggestions", () => {
  it("opens on a trigger and starts at the first enabled item", () => {
    const { suggestions } = setup({ initial: "@", items: [ITEMS[1]!, ITEMS[0]!] });
    expect(suggestions.open.value).toBe(true);
    expect(suggestions.highlightedIndex.value).toBe(1);
    expect(suggestions.activeItem.value?.id).toBe("ada");
  });

  it("skips disabled items in both directions and wraps", () => {
    const { suggestions } = setup({ initial: "@" });
    const onKeydown = suggestions.getInputProps().onKeydown as (event: KeyboardEvent) => void;

    onKeydown(key("ArrowDown"));
    expect(suggestions.highlightedIndex.value).toBe(2);
    onKeydown(key("ArrowDown"));
    expect(suggestions.highlightedIndex.value).toBe(0);
    onKeydown(key("ArrowUp"));
    expect(suggestions.highlightedIndex.value).toBe(2);
  });

  it("prevents Enter from sending while no item can be selected", () => {
    const { suggestions } = setup({ initial: "@", items: [ITEMS[1]!] });
    const onKeydown = suggestions.getInputProps().onKeydown as (event: KeyboardEvent) => void;
    const enter = key("Enter");
    onKeydown(enter);
    expect(enter.preventDefault).toHaveBeenCalled();

    const closed = setup({ initial: "plain" });
    const onClosedKeydown = closed.suggestions.getInputProps().onKeydown as (
      event: KeyboardEvent,
    ) => void;
    const closedEnter = key("Enter");
    onClosedKeydown(closedEnter);
    expect(closedEnter.preventDefault).not.toHaveBeenCalled();
  });

  it("closes on Escape and reopens from input", () => {
    const { suggestions } = setup({ initial: "@" });
    const props = suggestions.getInputProps();
    const onKeydown = props.onKeydown as (event: KeyboardEvent) => void;
    const escapeKey = key("Escape");
    onKeydown(escapeKey);
    expect(escapeKey.preventDefault).toHaveBeenCalled();
    expect(suggestions.open.value).toBe(false);

    const textarea = document.createElement("textarea");
    (props.onInput as (event: Event) => void)(
      inputEvent(textarea, { value: "@a", selectionStart: 2 }),
    );
    expect(suggestions.open.value).toBe(true);
  });

  it("guards against IME composition and resyncs after composition ends", () => {
    const { suggestions } = setup({ initial: "@" });
    const props = suggestions.getInputProps();
    const onKeydown = props.onKeydown as (event: KeyboardEvent) => void;

    onKeydown(key("ArrowDown", { isComposing: true }));
    onKeydown(key("ArrowDown", { keyCode: 229 }));
    expect(suggestions.highlightedIndex.value).toBe(0);

    (props.onCompositionStart as () => void)();
    onKeydown(key("ArrowDown"));
    expect(suggestions.highlightedIndex.value).toBe(0);

    const textarea = document.createElement("textarea");
    (props.onInput as (event: Event) => void)(
      inputEvent(textarea, { value: "hi @m", selectionStart: 5 }),
    );
    (props.onCompositionEnd as (event: Event) => void)(
      inputEvent(textarea, { value: "hi @m", selectionStart: 5 }),
    );
    expect(suggestions.items.value).toHaveLength(3);
    expect(suggestions.open.value).toBe(true);
  });

  it("keeps the popup open when focus moves inside the list", () => {
    const { suggestions } = setup({ initial: "@" });
    const list = document.createElement("div");
    const option = document.createElement("div");
    list.append(option);
    document.body.append(list);
    (suggestions.getListProps().ref as (value: unknown) => void)(list);

    const onBlur = suggestions.getInputProps().onBlur as (event: FocusEvent) => void;
    onBlur({ relatedTarget: option } as unknown as FocusEvent);
    expect(suggestions.open.value).toBe(true);

    onBlur({ relatedTarget: document.body } as unknown as FocusEvent);
    expect(suggestions.open.value).toBe(false);
  });

  it("selects the highlighted item and moves the caret past the insertion", async () => {
    const { value, suggestions } = setup({ initial: "Hi @", items: [ITEMS[0]!, ITEMS[2]!] });
    const input = document.createElement("textarea");
    input.value = "Hi @";
    input.selectionStart = 4;
    input.selectionEnd = 4;
    (suggestions.getInputProps().ref as (value: unknown) => void)(input);

    const onKeydown = suggestions.getInputProps().onKeydown as (event: KeyboardEvent) => void;
    const enter = key("Enter");
    onKeydown(enter);
    input.value = value.current;
    await nextTick();

    expect(enter.preventDefault).toHaveBeenCalled();
    expect(value.current).toBe("Hi @ada");
    expect(input.selectionStart).toBe(7);
    expect(suggestions.open.value).toBe(false);
  });

  it("supports programmatic insertion and clearing", () => {
    const { value, suggestions } = setup({ initial: "Hello" });
    suggestions.insert(" there");
    expect(value.current).toBe("Hello there");
    suggestions.clear();
    expect(value.current).toBe("");
    expect(suggestions.open.value).toBe(false);
  });

  it("scrolls the highlighted option into view when it sits outside the list", async () => {
    const { suggestions } = setup({ initial: "@" });
    const list = document.createElement("div");
    const option = document.createElement("div");
    option.dataset.composerSuggestionIndex = "2";
    option.scrollIntoView = vi.fn();
    list.append(option);
    document.body.append(list);
    (suggestions.getListProps().ref as (value: unknown) => void)(list);
    vi.spyOn(list, "getBoundingClientRect").mockReturnValue({
      top: 0,
      bottom: 40,
    } as DOMRect);
    vi.spyOn(option, "getBoundingClientRect").mockReturnValue({
      top: 60,
      bottom: 80,
    } as DOMRect);

    const onKeydown = suggestions.getInputProps().onKeydown as (event: KeyboardEvent) => void;
    onKeydown(key("ArrowUp"));
    await nextTick();
    expect(option.scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  });

  it("merges caller handlers with the internal ones", () => {
    const { suggestions } = setup({ initial: "@" });
    const callerKeydown = vi.fn();
    const props = suggestions.getInputProps({ onKeydown: [callerKeydown] });
    (props.onKeydown as (event: KeyboardEvent) => void)(key("ArrowDown"));
    expect(callerKeydown).toHaveBeenCalledTimes(1);
    expect(suggestions.highlightedIndex.value).toBe(2);
  });

  it("exposes listbox and option semantics", () => {
    const { suggestions } = setup({ initial: "@" });
    const listProps = suggestions.getListProps();
    expect(listProps.role).toBe("listbox");
    const optionProps = suggestions.getOptionProps(ITEMS[0]!, 0);
    expect(optionProps).toMatchObject({
      "aria-selected": true,
      "data-highlighted": "",
      role: "option",
    });
    const disabled = suggestions.getOptionProps(ITEMS[1]!, 1);
    expect(disabled).toMatchObject({ "aria-disabled": true, "data-disabled": "" });
  });
});
