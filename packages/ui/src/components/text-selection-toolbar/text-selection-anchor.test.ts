import { afterEach, expect, it, vi } from "vitest";

import { createTextSelectionAnchor, getTextSelectionFocusRect } from "./text-selection-anchor";

const rect = (top: number, left: number, width: number, height = 10) =>
  ({
    bottom: top + height,
    height,
    left,
    right: left + width,
    top,
    width,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

const fakeRange = (parts: Partial<Range> & Record<string, unknown>) =>
  ({
    collapsed: false,
    commonAncestorContainer: document.body,
    endContainer: document.body,
    endOffset: 0,
    intersectsNode: () => true,
    startContainer: document.body,
    startOffset: 0,
    getBoundingClientRect: () => rect(90, 10, 20),
    getClientRects: () => [],
    ...parts,
  }) as unknown as Range;

const fakeSelection = (overrides: Partial<Selection> & Record<string, unknown>) =>
  ({
    anchorNode: null,
    anchorOffset: 0,
    direction: undefined,
    focusNode: null,
    focusOffset: 0,
    isCollapsed: false,
    rangeCount: 1,
    getRangeAt: () => fakeRange({}),
    ...overrides,
  }) as unknown as Selection;

afterEach(() => {
  vi.restoreAllMocks();
});

it("unions the selection rectangles on the focus line and returns a serializable rect", () => {
  const first = document.createTextNode("first");
  const second = document.createTextNode("second");
  const root = document.createElement("p");
  root.append(first, second);
  const rects = new Map<Node, DOMRect[]>([
    [first, [rect(0, 0, 40), rect(0, 40, 30, 10), rect(0, 10, 0, 0)]],
    [second, [rect(20, 0, 50), rect(20, 50, 20)]],
  ]);
  const parts: Array<{ start: [Node, number] | null; end: [Node, number] | null }> = [];
  vi.spyOn(document, "createRange").mockImplementation(() => {
    let selected: Node | null = null;
    const calls = { end: null as [Node, number] | null, start: null as [Node, number] | null };
    parts.push(calls);
    return {
      getClientRects: () => rects.get(selected ?? root) ?? [],
      selectNodeContents: (node: Node) => {
        selected = node;
      },
      setEnd: (node: Node, offset: number) => {
        calls.end = [node, offset];
      },
      setStart: (node: Node, offset: number) => {
        calls.start = [node, offset];
      },
    } as unknown as Range;
  });
  const range = fakeRange({
    commonAncestorContainer: root,
    endContainer: second,
    endOffset: 3,
    intersectsNode: (node: Node) => node === first || node === second,
    startContainer: first,
    startOffset: 1,
  });

  const result = getTextSelectionFocusRect(range);
  expect(result.left).toBe(0);
  expect(result.right).toBe(70);
  expect(result.top).toBe(20);
  expect(result.bottom).toBe(30);
  expect(parts[0]?.start).toEqual([first, 1]);
  expect(parts[0]?.end).toBeNull();
  expect(parts[1]?.end).toEqual([second, 3]);
  expect(result.toJSON()).toMatchObject({ left: 0, right: 70, top: 20, bottom: 30 });

  const backward = getTextSelectionFocusRect(range, true);
  expect(backward.left).toBe(0);
  expect(backward.right).toBe(70);
  expect(backward.top).toBe(0);
  expect(backward.bottom).toBe(10);
});

it("measures a text-node range directly and falls back when no boxes are laid out", () => {
  const text = document.createTextNode("text");
  const partRects = [rect(4, 8, 12), rect(8, 0, 0, 0)];
  vi.spyOn(document, "createRange").mockImplementation(
    () =>
      ({
        getClientRects: () => partRects as unknown as DOMRectList,
        selectNodeContents: () => {},
        setEnd: () => {},
        setStart: () => {},
      }) as unknown as Range,
  );
  const range = fakeRange({
    commonAncestorContainer: text,
    startContainer: text,
    getBoundingClientRect: () => rect(70, 5, 10),
  });
  expect(getTextSelectionFocusRect(range)).toEqual(
    expect.objectContaining({ left: 8, right: 20, top: 4, bottom: 14 }),
  );

  const noDocument = fakeRange({
    startContainer: { ownerDocument: null } as unknown as Node,
    getBoundingClientRect: () => rect(70, 6, 20),
  });
  expect(getTextSelectionFocusRect(noDocument)).toEqual(
    expect.objectContaining({ left: 6, right: 26, top: 70 }),
  );
  const empty = fakeRange({ commonAncestorContainer: text });
  partRects.length = 0;
  expect(getTextSelectionFocusRect(empty)).toEqual(
    expect.objectContaining({ left: 10, right: 30, top: 90 }),
  );
});

it("treats touching rectangles as different lines when they meet at half height", () => {
  const text = document.createTextNode("line");
  const rects = [rect(0, 0, 10, 10), rect(5, 10, 10, 10)];
  vi.spyOn(document, "createRange").mockImplementation(
    () =>
      ({
        getClientRects: () => rects,
        selectNodeContents: () => {},
        setEnd: () => {},
        setStart: () => {},
      }) as unknown as Range,
  );
  const range = fakeRange({ commonAncestorContainer: text, startContainer: text });
  expect(getTextSelectionFocusRect(range)).toEqual(
    expect.objectContaining({ left: 10, right: 20, top: 5, bottom: 15 }),
  );
});

it("returns null for empty selections", () => {
  expect(createTextSelectionAnchor(fakeSelection({ isCollapsed: true }))).toBeNull();
  expect(createTextSelectionAnchor(fakeSelection({ rangeCount: 0 }))).toBeNull();
});

it("chooses backward direction from direction metadata and caret offsets", () => {
  const first = document.createTextNode("a");
  const second = document.createTextNode("b");
  const root = document.createElement("p");
  root.append(first, second);
  const rects = [rect(0, 0, 10), rect(20, 0, 10)];
  const parts: Array<{ end: Node | null; start: Node | null }> = [];
  vi.spyOn(document, "createRange").mockImplementation(() => {
    const part = { end: null as Node | null, start: null as Node | null };
    parts.push(part);
    return {
      get collapsed() {
        return part.end !== null;
      },
      getClientRects: () => rects,
      selectNodeContents: () => {},
      setEnd: (node: Node) => {
        part.end = node;
      },
      setStart: (node: Node) => {
        part.start = node;
      },
    } as unknown as Range;
  });
  const cloned = fakeRange({
    commonAncestorContainer: second,
    startContainer: second,
    getClientRects: () => rects as unknown as DOMRectList,
  });
  const base = {
    getRangeAt: () => fakeRange({ cloneRange: () => cloned }),
    isCollapsed: false,
    rangeCount: 1,
  };

  const backward = createTextSelectionAnchor(
    fakeSelection({
      ...base,
      anchorNode: second,
      anchorOffset: 1,
      focusNode: first,
      focusOffset: 0,
    }),
  );
  expect(backward?.getBoundingClientRect().top).toBe(0);

  const forward = createTextSelectionAnchor(
    fakeSelection({
      ...base,
      anchorNode: first,
      focusNode: second,
      direction: "forward",
    }),
  );
  expect(forward?.getBoundingClientRect().top).toBe(20);
  expect(forward?.getClientRects()).toHaveLength(1);

  const byOrder = createTextSelectionAnchor(
    fakeSelection({
      ...base,
      anchorNode: second,
      anchorOffset: 1,
      focusNode: second,
      focusOffset: 0,
    }),
  );
  expect(byOrder?.getBoundingClientRect().top).toBe(0);
});

it("uses the range probe when the anchor and focus are in different nodes", () => {
  const first = document.createTextNode("a");
  const second = document.createTextNode("b");
  let collapsed = true;
  vi.spyOn(document, "createRange").mockImplementation(
    () =>
      ({
        get collapsed() {
          return collapsed;
        },
        getClientRects: () => [rect(0, 0, 10), rect(20, 0, 10)],
        selectNodeContents: () => {},
        setEnd: () => {},
        setStart: () => {},
      }) as unknown as Range,
  );
  const cloned = fakeRange({
    commonAncestorContainer: second,
    startContainer: second,
    getClientRects: () => [rect(0, 0, 10), rect(20, 0, 10)] as unknown as DOMRectList,
  });
  const base = {
    getRangeAt: () => fakeRange({ cloneRange: () => cloned }),
    isCollapsed: false,
    rangeCount: 1,
  };
  expect(
    createTextSelectionAnchor(
      fakeSelection({
        ...base,
        anchorNode: first,
        anchorOffset: 0,
        focusNode: second,
        focusOffset: 1,
      }),
    )?.getBoundingClientRect().top,
  ).toBe(0);
  collapsed = false;
  expect(
    createTextSelectionAnchor(
      fakeSelection({
        ...base,
        anchorNode: first,
        anchorOffset: 0,
        focusNode: second,
        focusOffset: 1,
      }),
    )?.getBoundingClientRect().top,
  ).toBe(20);
  expect(
    createTextSelectionAnchor(
      fakeSelection({ ...base, anchorNode: null, focusNode: second }),
    )?.getBoundingClientRect().top,
  ).toBe(20);
});

it("resolves and overrides the context element at the focus or range boundary", () => {
  const first = document.createElement("span");
  const second = document.createElement("span");
  const root = document.createElement("div");
  root.append(first, second);
  const text = document.createTextNode("tail");
  root.append(text);
  const cloned = fakeRange({
    commonAncestorContainer: root,
    endContainer: root,
    endOffset: 0,
    startContainer: root,
    getClientRects: () => [] as unknown as DOMRectList,
  });
  const base = {
    getRangeAt: () => fakeRange({ cloneRange: () => cloned }),
    isCollapsed: false,
    rangeCount: 1,
  };
  expect(
    createTextSelectionAnchor(fakeSelection({ ...base, focusNode: root, focusOffset: 0 }))
      ?.contextElement,
  ).toBe(first);
  expect(
    createTextSelectionAnchor(fakeSelection({ ...base, focusNode: root, focusOffset: 1 }))
      ?.contextElement,
  ).toBe(second);
  expect(
    createTextSelectionAnchor(fakeSelection({ ...base, focusNode: text, focusOffset: 0 }))
      ?.contextElement,
  ).toBe(root);
  const explicit = document.createElement("aside");
  expect(
    createTextSelectionAnchor(fakeSelection({ ...base, focusNode: root, focusOffset: 0 }), explicit)
      ?.contextElement,
  ).toBe(explicit);
  expect(
    createTextSelectionAnchor(fakeSelection({ ...base, focusNode: null, focusOffset: 0 }))
      ?.contextElement,
  ).toBe(first);
});
