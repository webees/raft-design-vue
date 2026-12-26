/** The document a node belongs to, falling back to the ambient document. */
export function ownerDocument(node: Node | null | undefined): Document {
  if (!node) return document;
  if (node.nodeType === 9) return node as Document;
  return node.ownerDocument ?? document;
}

/** The window a node belongs to: the ambient one for the page document. */
export function ownerWindow(node: Node | null | undefined): Window & typeof globalThis {
  const doc = ownerDocument(node);
  if (doc === document) return window;
  return (doc.defaultView as (Window & typeof globalThis) | null) ?? window;
}

export function isNode(value: unknown): value is Node {
  return (
    typeof value === "object" && value !== null && typeof (value as Node).nodeType === "number"
  );
}

export function isElement(value: unknown): value is Element {
  return isNode(value) && value.nodeType === 1;
}

/** Whether a value is an HTML element, including one from another window. */
export function isHTMLElement(value: unknown): value is HTMLElement {
  return isElement(value) && value instanceof ownerWindow(value).HTMLElement;
}
