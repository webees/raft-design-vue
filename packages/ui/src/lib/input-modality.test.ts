import { afterEach, describe, expect, it, vi } from "vitest";

import { installInputModality } from "./input-modality";

const attribute = () => document.documentElement.getAttribute("data-input-modality");

describe("installInputModality", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-input-modality");
    vi.restoreAllMocks();
  });

  it("marks a pointer press", () => {
    const uninstall = installInputModality();
    document.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerType: "mouse",
        width: 12,
        height: 12,
      }),
    );
    expect(attribute()).toBe("pointer");
    uninstall();
    expect(attribute()).toBeNull();
  });

  it("marks keyboard navigation", () => {
    const uninstall = installInputModality();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    expect(attribute()).toBe("keyboard");
    uninstall();
  });

  it("keeps the attribute until the last installation leaves", () => {
    const first = installInputModality();
    const second = installInputModality();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    first();
    expect(attribute()).toBe("keyboard");
    second();
    expect(attribute()).toBeNull();
  });

  it("keeps navigation visible and ignores zero-size pointer moves", () => {
    const uninstall = installInputModality();
    document.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerType: "mouse",
        width: 0,
        height: 0,
      }),
    );
    expect(attribute()).toBe("virtual");
    document.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        pointerType: "mouse",
        width: 12,
        height: 12,
      }),
    );
    expect(attribute()).toBe("pointer");
    document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "F6" }));
    expect(attribute()).toBe("keyboard");
    document.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        pointerType: "mouse",
        width: 12,
        height: 12,
      }),
    );
    expect(attribute()).toBe("keyboard");
    document.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerType: "mouse",
        width: 12,
        height: 12,
      }),
    );
    expect(attribute()).toBe("pointer");
    document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Tab" }));
    expect(attribute()).toBe("keyboard");
    uninstall();
  });

  it("keeps modifier and text-entry keys out of keyboard modality", () => {
    const uninstall = installInputModality();
    const input = document.createElement("input");
    document.body.append(input);
    document.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerType: "mouse",
        width: 12,
        height: 12,
      }),
    );
    for (const key of ["Shift", "Control", "Alt", "Meta"]) {
      document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key }));
      expect(attribute()).toBe("pointer");
    }
    const textarea = document.createElement("textarea");
    document.body.append(textarea);
    for (const key of ["ArrowLeft", "Home", "Enter", "Escape"]) {
      const target = key === "Enter" || key === "Escape" ? textarea : input;
      target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key }));
      expect(attribute()).toBe("pointer");
    }
    document.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, key: "Tab", metaKey: true }),
    );
    expect(attribute()).toBe("pointer");
    uninstall();
  });

  it("turns an editing Escape followed by focus leaving the field into keyboard use", () => {
    const uninstall = installInputModality();
    const input = document.createElement("input");
    const outside = document.createElement("button");
    document.body.append(input, outside);
    vi.spyOn(performance, "now").mockReturnValue(1000);
    document.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerType: "mouse",
        width: 12,
        height: 12,
      }),
    );
    input.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Escape" }));
    expect(attribute()).toBe("pointer");
    vi.spyOn(performance, "now").mockReturnValue(1200);
    outside.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(attribute()).toBe("keyboard");
    uninstall();
  });

  it("treats an unrelated focus move after the cause window as virtual", () => {
    const uninstall = installInputModality();
    const outside = document.createElement("button");
    document.body.append(outside);
    vi.spyOn(performance, "now").mockReturnValue(1000);
    document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Tab" }));
    vi.spyOn(performance, "now").mockReturnValue(2500);
    outside.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(attribute()).toBe("virtual");
    uninstall();
  });

  it("supports a second document and ignores repeated cleanup", () => {
    const foreign = document.implementation.createHTMLDocument("foreign");
    const first = installInputModality(foreign);
    const second = installInputModality(foreign);
    foreign.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Tab" }));
    expect(foreign.documentElement.getAttribute("data-input-modality")).toBe("keyboard");
    first();
    first();
    expect(foreign.documentElement.getAttribute("data-input-modality")).toBe("keyboard");
    second();
    expect(foreign.documentElement.getAttribute("data-input-modality")).toBeNull();
  });

  it("distinguishes text-entry types, editable ancestors and composed shadow targets", () => {
    const uninstall = installInputModality();
    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "open" });
    const shadowInput = document.createElement("input");
    shadowInput.type = "text";
    const shadowButton = document.createElement("button");
    shadow.append(shadowInput, shadowButton);
    document.body.append(host);
    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    editable.innerHTML = "<span><button>Nested</button></span>";
    const nested = editable.querySelector("button")!;
    document.body.append(editable);

    document.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerType: "mouse",
        width: 12,
        height: 12,
      }),
    );
    expect(attribute()).toBe("pointer");

    const plain = document.createElement("input");
    const checkbox = Object.assign(document.createElement("input"), { type: "checkbox" });
    const enumInput = Object.assign(document.createElement("input"), { type: "date" });
    document.body.append(plain, checkbox, enumInput);
    for (const element of [plain, enumInput]) {
      element.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowDown" }));
      expect(attribute()).toBe("pointer");
    }
    checkbox.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowDown" }));
    expect(attribute()).toBe("keyboard");

    document.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch", width: 0, height: 0 }),
    );
    expect(attribute()).toBe("virtual");
    document.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        pointerType: "touch",
        width: 12,
        height: 12,
      }),
    );
    expect(attribute()).toBe("virtual");
    document.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerType: "mouse",
        width: 1,
        height: 1,
        pressure: 0,
        detail: 0,
      }),
    );
    expect(attribute()).toBe("virtual");
    document.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerType: "mouse",
        width: 1,
        height: 1,
        pressure: 0.5,
        detail: 0,
      }),
    );
    expect(attribute()).toBe("pointer");

    const editableInput = document.createElement("div");
    editableInput.setAttribute("contenteditable", "plaintext-only");
    document.body.append(editableInput);
    editableInput.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter" }));
    expect(attribute()).toBe("pointer");

    shadowButton.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, composed: true, key: "ArrowDown" }),
    );
    expect(attribute()).toBe("keyboard");
    editable.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerType: "mouse",
        width: 12,
        height: 12,
      }),
    );
    nested.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowDown" }));
    expect(attribute()).toBe("pointer");
    uninstall();
  });

  it("keeps focus inside an editing field and flips to virtual after the cause window", () => {
    const uninstall = installInputModality();
    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    const child = document.createElement("button");
    editable.append(child);
    const outside = document.createElement("button");
    document.body.append(editable, outside);
    let time = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => time);
    document.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerType: "mouse",
        width: 12,
        height: 12,
      }),
    );
    editable.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Escape" }));
    child.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(attribute()).toBe("pointer");
    child.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(attribute()).toBe("pointer");
    time = 1500;
    editable.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter" }));
    outside.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(attribute()).toBe("keyboard");
    time = 3000;
    outside.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(attribute()).toBe("virtual");
    uninstall();
  });
});
