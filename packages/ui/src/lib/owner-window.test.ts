import { describe, expect, it } from "vitest";

import { isHTMLElement, ownerWindow } from "./owner-window";

describe("ownerWindow", () => {
  it("uses the ambient window for the page document and detached nodes", () => {
    expect(ownerWindow(document)).toBe(window);
    expect(ownerWindow(document.createElement("div"))).toBe(window);
    expect(ownerWindow(null)).toBe(window);
  });

  it("falls back to the ambient window when another document has no window", () => {
    const doc = document.implementation.createHTMLDocument();
    expect(ownerWindow(doc.body)).toBe(window);
  });

  it("recognises elements from the page and rejects non-elements", () => {
    expect(isHTMLElement(document.createElement("div"))).toBe(true);
    expect(isHTMLElement(document.createTextNode("x"))).toBe(false);
    expect(isHTMLElement({ nodeType: 1 })).toBe(false);
    expect(isHTMLElement(null)).toBe(false);
  });
});
