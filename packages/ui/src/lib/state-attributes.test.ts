import { afterEach, describe, expect, it, vi } from "vitest";

import { installStateAttributes, syncStateAttributes } from "./state-attributes";

const element = (state: string): HTMLElement => {
  const node = document.createElement("div");
  node.setAttribute("data-state", state);
  return node;
};

describe("syncStateAttributes", () => {
  it("mirrors checked and unchecked", () => {
    const checked = element("checked");
    syncStateAttributes(checked);
    expect(checked.hasAttribute("data-checked")).toBe(true);

    checked.setAttribute("data-state", "unchecked");
    syncStateAttributes(checked);
    expect(checked.hasAttribute("data-checked")).toBe(false);
    expect(checked.hasAttribute("data-unchecked")).toBe(true);
  });

  it("mirrors open onto data-open and data-popup-open", () => {
    const open = element("open");
    syncStateAttributes(open);
    expect(open.hasAttribute("data-open")).toBe(true);
    expect(open.hasAttribute("data-popup-open")).toBe(true);

    open.setAttribute("data-state", "closed");
    syncStateAttributes(open);
    expect(open.hasAttribute("data-open")).toBe(false);
    expect(open.hasAttribute("data-popup-open")).toBe(false);
  });

  it("mirrors toggle state and clears stale mirrors", () => {
    const toggle = element("on");
    syncStateAttributes(toggle);
    expect(toggle.hasAttribute("data-pressed")).toBe(true);
    toggle.setAttribute("data-state", "off");
    syncStateAttributes(toggle);
    expect(toggle.hasAttribute("data-pressed")).toBe(false);
    expect(toggle.hasAttribute("data-unchecked")).toBe(true);
  });

  it("mirrors every supported state and preserves caller-owned attributes", () => {
    const states = ["indeterminate", "selected", "active", "complete"] as const;
    for (const state of states) {
      const node = element(state);
      syncStateAttributes(node);
      expect(node.hasAttribute(`data-${state}`)).toBe(true);
      node.removeAttribute("data-state");
      syncStateAttributes(node);
      expect(node.hasAttribute(`data-${state}`)).toBe(false);
    }
    const owned = element("checked");
    owned.setAttribute("data-checked", "consumer");
    syncStateAttributes(owned);
    owned.setAttribute("data-state", "unchecked");
    syncStateAttributes(owned);
    expect(owned.getAttribute("data-checked")).toBe("consumer");
    expect(owned.hasAttribute("data-unchecked")).toBe(true);
    syncStateAttributes(null);
  });
});

describe("installStateAttributes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("mirrors existing, added and updated elements and disconnects cleanly", async () => {
    const foreign = document.implementation.createHTMLDocument("state");
    const existing = element("checked");
    const added = element("open");
    const nested = element("active");
    added.append(nested);
    foreign.body.append(existing);
    const uninstall = installStateAttributes(foreign);
    expect(uninstall).toBeTypeOf("function");
    expect(existing.hasAttribute("data-checked")).toBe(true);

    foreign.body.append(added);
    await Promise.resolve();
    expect(added.hasAttribute("data-popup-open")).toBe(true);
    expect(nested.hasAttribute("data-active")).toBe(true);

    existing.setAttribute("data-state", "on");
    await Promise.resolve();
    expect(existing.hasAttribute("data-checked")).toBe(true);
    expect(existing.hasAttribute("data-pressed")).toBe(true);
    expect(existing.hasAttribute("data-unchecked")).toBe(false);

    uninstall?.();
    existing.setAttribute("data-state", "off");
    await Promise.resolve();
    expect(existing.hasAttribute("data-unchecked")).toBe(false);
  });

  it("is idempotent until uninstalled", () => {
    const foreign = document.implementation.createHTMLDocument("state");
    const first = installStateAttributes(foreign);
    expect(installStateAttributes(foreign)).toBeUndefined();
    first?.();
    expect(installStateAttributes(foreign)).toBeTypeOf("function");
  });
});
